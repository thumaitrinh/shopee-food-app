
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDR_ZoumWHqIOf2FykAtvzz6IBgmDzhZnY",
  authDomain: "office-lunch-project.firebaseapp.com",
  projectId: "office-lunch-project",
  storageBucket: "office-lunch-project.firebasestorage.app",
  messagingSenderId: "540227803685",
  appId: "1:540227803685:web:0441553979349661523dcc",
  measurementId: "G-EPP1NR6NSN"
};

// Khởi tạo app
const app = initializeApp(firebaseConfig);

// CỰC KỲ QUAN TRỌNG: Phải export các biến này để page.tsx không bị lỗi đỏ
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();