import { db } from "./firebase-setup.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const form = document.getElementById('student-login-form');
const msg = document.getElementById('login-msg');

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const rollNumber = document.getElementById('roll').value.trim().toUpperCase();

  try {
    msg.textContent = "Checking...";
    const q = query(
      collection(db, "artifacts/attendance-system-prod/public/data/users"),
      where("role", "==", "Student"),
      where("rollNumber", "==", rollNumber)
    );

    const snap = await getDocs(q);
    if (snap.empty) {
      msg.textContent = "❌ Invalid Roll Number. Please try again.";
      return;
    }

    const student = snap.docs[0].data();
    localStorage.setItem("studentSession", JSON.stringify(student));

    msg.textContent = "✅ Welcome " + student.name + "!";
    setTimeout(() => window.location.href = "student-dashboard.html", 1000);
  } catch (err) {
    console.error(err);
    msg.textContent = "⚠️ Error: " + err.message;
  }
});
