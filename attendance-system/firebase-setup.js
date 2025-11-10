import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// 🔧 Replace these with your Firebase config
export const firebaseConfig = {
  apiKey: "AIzaSyAN9_ZbycWVLw0af2otwQBQmfQOSSIcLeg",
  authDomain: "attendance-system-6beb4.firebaseapp.com",
  projectId: "attendance-system-6beb4",
  storageBucket: "attendance-system-6beb4.firebasestorage.app",
  messagingSenderId: "275057387189",
  appId: "1:275057387189:web:963980aab9fcd834c700fc"
};

export const APP_ID = 'attendance-system-prod';
export const DATA_ROOT = `artifacts/${APP_ID}/public/data`;

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
