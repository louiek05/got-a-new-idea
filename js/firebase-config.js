// ⚠️ 請把下面的值換成你自己的 Firebase 專案設定
// Firebase Console → 專案設定 → 你的應用程式 → firebaseConfig

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDo5MjMjGKjwBtSC4XDZjKTSe9diPMTlEs",
  authDomain: "got-a-new-idea.firebaseapp.com",
  databaseURL: "https://got-a-new-idea-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "got-a-new-idea",
  storageBucket: "got-a-new-idea.firebasestorage.app",
  messagingSenderId: "662504094780",
  appId: "1:662504094780:web:f2ff570eed6fd63c2ad739"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
