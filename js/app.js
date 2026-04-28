import { auth, db } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  collection, doc, addDoc, getDocs, getDoc, deleteDoc,
  updateDoc, query, where, orderBy, onSnapshot, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ─── 管理員 UID（設定好之後填入你的 Firebase UID）───
// 登入後在 Firebase Console → Authentication 找到你的 UID
const ADMIN_UID = "YOUR_ADMIN_UID";

// ─── STATE ───
const TODAY = new Date().toISOString().split("T")[0];
let currentUser = null;
let isAdmin = false;
let allTasks = [];
let myTasks = [];
let recentIds = [];
let skipCount = 0;
let currentTask = null;

// ─── DOM HELPERS ───
const $ = id => document.getElementById(id);
function showScreen(name) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  $(`page-${name}`).classList.add("active");
}
function showTab(name) {
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".bnav-btn").forEach(b => b.classList.remove("active"));
  $(`tab-${name}`)?.classList.add("active");
  $(`bnav-${name}`)?.classList.add("active");
  if (name === "mine") renderMyTasks();
  if (name === "admin") renderAdmin();
}
function showErr(msg) {
  const el = $("login-err");
  el.textContent = msg;
}

// ─── AUTH ───
window.doLogin = async function () {
  const email = $("login-email").value.trim();
  const pass = $("login-password").value;
  if (!email || !pass) { showErr("請填寫電子郵件和密碼"); return; }
  try {
    await signInWithEmailAndPassword(auth, email, pass);
  } catch (e) {
    showErr(e.code === "auth/invalid-credential" ? "帳號或密碼錯誤" : "登入失敗：" + e.message);
  }
};

window.doRegister = async function () {
  const email = $("login-email").value.trim();
  const pass = $("login-password").value;
  if (!email || !pass) { showErr("請填寫電子郵件和密碼"); return; }
  if (pass.length < 6) { showErr("密碼至少需要 6 個字元"); return; }
  const name = prompt("請輸入你的暱稱：");
  if (!name) return;
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, pass);
    await updateProfile(cred.user, { displayName: name });
  } catch (e) {
    showErr(e.code === "auth/email-already-in-use" ? "此信箱已被註冊" : "註冊失敗：" + e.message);
  }
};

window.doAdminLogin = async function () {
  const email = $("login-email").value.trim();
  const pass = $("login-password").value;
  if (!email || !pass) { showErr("請填寫管理員帳號和密碼"); return; }
  try {
    await signInWithEmailAndPassword(auth, email, pass);
  } catch (e) {
    showErr("管理員登入失敗：" + e.message);
  }
};

window.doLogout = async function () {
  await signOut(auth);
};

// ─── AUTH STATE ───
onAuthStateChanged(auth, async user => {
  if (user) {
    currentUser = user;
    isAdmin = user.uid === ADMIN_UID;
    $("topbar-name").textContent = user.displayName || user.email;
    $("home-greeting").textContent = "嗨，" + (user.displayName || "冒險家") + "！";
    buildBottomNav();
    showScreen("app");
    showTab("home");
    await loadTasks();
    loadMyTasks();
  } else {
    currentUser = null;
    isAdmin = false;
    showScreen("login");
  }
});

// ─── BUILD NAV ───
function buildBottomNav() {
  const tabs = [
    { id: "home", icon: "⌂", label: "首頁" },
    { id: "mine", icon: "☰", label: "我的清單" },
    { id: "add", icon: "+", label: "新增任務" },
  ];
  if (isAdmin) tabs.push({ id: "admin", icon: "⚙", label: "後台管理" });
  $("bottom-nav").innerHTML = tabs
    .map(t => `<button class="bnav-btn" id="bnav-${t.id}" onclick="showTabGlobal('${t.id}')">
      <span class="bnav-icon">${t.icon}</span>${t.label}
    </button>`)
    .join("");
}
window.showTabGlobal = showTab;

// ─── LOAD TASKS FROM FIRESTORE ───
async function loadTasks() {
  const snap = await getDocs(
    query(collection(db, "tasks"), where("status", "==", "approved"))
  );
  allTasks = [];
  snap.forEach(d => {
    const data = d.data();
    if (data.deadline >= TODAY) {
      allTasks.push({ id: d.id, ...data });
    }
  });
}

// ─── LOAD MY TASKS ───
function loadMyTasks() {
  if (!currentUser) return;
  onSnapshot(
    collection(db, "users", currentUser.uid, "myTasks"),
    snap => {
      myTasks = [];
      snap.forEach(d => {
        const data = d.data();
        if (data.deadline >= TODAY) myTasks.push({ firestoreId: d.id, ...data });
      });
      renderMyTasks();
    }
  );
}

// ─── TASK LOGIC ───
function getNextTask() {
  const active = allTasks.filter(t => t.deadline >= TODAY);
  if (!active.length) return null;
  let avail = active.filter(t => !recentIds.includes(t.id));
  if (!avail.length) { recentIds = []; avail = active; }
  const pick = avail[Math.floor(Math.random() * avail.length)];
  recentIds.push(pick.id);
  if (recentIds.length > Math.min(3, active.length - 1)) recentIds.shift();
  return pick;
}

function renderTaskCard() {
  currentTask = getNextTask();
  if (!currentTask) {
    $("task-card").innerHTML = '<div class="empty-state" style="color:#aaa">目前沒有任務<br>快去投稿一個吧！</div>';
    return;
  }
  $("task-content").textContent = currentTask.content;
  $("task-deadline").textContent = "截止 " + currentTask.deadline;
}

window.openAdventure = async function () {
  await loadTasks();
  renderTaskCard();
  $("task-overlay").classList.add("active");
};

window.closeAdventure = function () {
  $("task-overlay").classList.remove("active");
  skipCount = 0;
  $("skip-counter").textContent = "";
  $("dare-banner").style.display = "none";
};

window.skipTask = function () {
  skipCount++;
  $("skip-counter").textContent = "已跳過 " + skipCount + " 次";
  if (skipCount % 3 === 0) {
    const b = $("dare-banner");
    b.style.display = "block";
    setTimeout(() => b.style.display = "none", 2800);
  }
  renderTaskCard();
};

window.acceptTask = async function () {
  if (!currentTask || !currentUser) return;
  const already = myTasks.find(t => t.taskId === currentTask.id);
  if (!already) {
    await addDoc(collection(db, "users", currentUser.uid, "myTasks"), {
      taskId: currentTask.id,
      content: currentTask.content,
      deadline: currentTask.deadline,
      acceptedAt: serverTimestamp()
    });
  }
  closeAdventure();
  showTab("mine");
};

// ─── MY TASKS RENDER ───
function renderMyTasks() {
  const el = $("my-tasks-list");
  if (!el) return;
  if (!myTasks.length) {
    el.innerHTML = '<div class="empty-state">還沒有接受任何任務<br>按下「開始冒險」去探索吧！</div>';
    return;
  }
  el.innerHTML = '<div class="task-list">' +
    myTasks.map(t => `
      <div class="task-item">
        <div class="tc">${t.content}</div>
        <div class="td">截止 ${t.deadline}</div>
      </div>
    `).join("") +
    "</div>";
}

// ─── SUBMIT TASK ───
window.submitTask = async function () {
  const content = $("new-content").value.trim();
  const deadline = $("new-deadline").value;
  if (!content) { alert("請填寫任務內容"); return; }
  if (!deadline) { alert("請選擇任務期限"); return; }
  if (deadline < TODAY) { alert("期限不能是過去的日期"); return; }
  await addDoc(collection(db, "tasks"), {
    content,
    deadline,
    status: "pending",
    submittedBy: currentUser.uid,
    createdAt: serverTimestamp()
  });
  $("new-content").value = "";
  $("new-deadline").value = "";
  alert("✓ 已送出，等待審核上線！");
  showTab("home");
};

// ─── ADMIN ───
async function renderAdmin() {
  if (!isAdmin) return;

  // Pending
  const pendingSnap = await getDocs(
    query(collection(db, "tasks"), where("status", "==", "pending"))
  );
  const pendingEl = $("pending-list");
  if (pendingSnap.empty) {
    pendingEl.innerHTML = '<div class="empty-admin">目前沒有待審任務</div>';
  } else {
    pendingEl.innerHTML = "";
    pendingSnap.forEach(d => {
      const data = d.data();
      const div = document.createElement("div");
      div.className = "admin-item";
      div.innerHTML = `
        <div>
          <div class="ac">${data.content}</div>
          <div class="ad">${data.deadline} <span class="badge badge-p">待審</span></div>
        </div>
        <div class="admin-actions">
          <button class="btn-approve" onclick="approveTask('${d.id}')">核准</button>
          <button class="btn-del" onclick="deleteTask('${d.id}')">刪除</button>
        </div>`;
      pendingEl.appendChild(div);
    });
  }

  // Pool
  const poolSnap = await getDocs(
    query(collection(db, "tasks"), where("status", "==", "approved"))
  );
  const poolEl = $("pool-list");
  const active = [];
  poolSnap.forEach(d => {
    const data = d.data();
    if (data.deadline >= TODAY) active.push({ id: d.id, ...data });
  });
  if (!active.length) {
    poolEl.innerHTML = '<div class="empty-admin">公共池是空的</div>';
  } else {
    poolEl.innerHTML = active.map(t => `
      <div class="admin-item">
        <div>
          <div class="ac">${t.content}</div>
          <div class="ad">${t.deadline} <span class="badge badge-l">上線中</span></div>
        </div>
        <div class="admin-actions">
          <button class="btn-del" onclick="deleteTask('${t.id}')">下架</button>
        </div>
      </div>`).join("");
  }
}

window.approveTask = async function (id) {
  await updateDoc(doc(db, "tasks", id), { status: "approved" });
  await loadTasks();
  renderAdmin();
};

window.deleteTask = async function (id) {
  await deleteDoc(doc(db, "tasks", id));
  allTasks = allTasks.filter(t => t.id !== id);
  renderAdmin();
};
