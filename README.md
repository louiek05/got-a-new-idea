# 我有一些點子

無聊時的任務抽卡 app，每次推薦一個，敢不敢就做看看？

---

## 🚀 設定步驟

### 1. 建立 Firebase 專案

1. 前往 [Firebase Console](https://console.firebase.google.com/)
2. 點「新增專案」，輸入專案名稱
3. 關閉 Google Analytics（非必要）→ 建立專案

### 2. 開啟 Authentication

1. 左側選單 → **Authentication** → 開始使用
2. 登入方式 → 啟用「**電子郵件/密碼**」

### 3. 建立 Firestore 資料庫

1. 左側選單 → **Firestore Database** → 建立資料庫
2. 選「**以測試模式啟動**」（之後再換成正式規則）
3. 選擇離你最近的伺服器區域

### 4. 取得 Firebase 設定

1. 專案設定（齒輪圖示）→ **你的應用程式** → 點「</>」新增 Web 應用程式
2. 複製 `firebaseConfig` 物件的內容
3. 貼到 `js/firebase-config.js` 裡取代對應的欄位

### 5. 設定管理員帳號

1. 先用 app 的「第一次來？註冊帳號」建立你的管理員帳號
2. Firebase Console → **Authentication** → 找到你的帳號 → 複製 UID
3. 把 UID 貼到以下兩個地方：
   - `js/app.js` 第 10 行：`const ADMIN_UID = "YOUR_ADMIN_UID"`
   - `firestore.rules` 裡所有 `YOUR_ADMIN_UID` 的地方

### 6. 套用 Firestore 安全規則

1. Firebase Console → **Firestore Database** → **規則**
2. 把 `firestore.rules` 的內容貼上去 → 發布

### 7. 上傳到 GitHub

```bash
git init
git add .
git commit -m "初始化：我有一些點子"
git remote add origin https://github.com/你的帳號/你的repo名稱.git
git push -u origin main
```

### 8. 部署到 Firebase Hosting（推薦）

```bash
npm install -g firebase-tools
firebase login
firebase init hosting
# 選你的專案
# public directory 填：. (當前目錄)
# Configure as single-page app? 選 No
firebase deploy
```

部署完成後會得到一個 `xxx.web.app` 的網址，直接可以用！

---

## 📁 檔案結構

```
points-app/
├── index.html          # 主頁面
├── css/
│   └── style.css       # 所有樣式
├── js/
│   ├── firebase-config.js   # ⚠️ 填入你的 Firebase 設定
│   └── app.js               # 主要邏輯
├── firestore.rules     # Firestore 安全規則
└── README.md
```

---

## 🔑 預設密碼邏輯

- 一般用戶：自行註冊帳號
- 管理員：用你設定的帳號登入，只要 UID 符合就會自動看到後台管理

---

## ✨ 功能

- 登入/註冊
- 首頁隨機抽任務（跳過3次觸發激將法）
- 接受任務→存入「我的清單」
- 投稿新任務→待審核
- 後台：審核待審任務、下架任務（管理員限定）
- 任務過期自動隱藏
