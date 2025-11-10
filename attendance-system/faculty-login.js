import { db } from "./firebase-setup.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const form = document.getElementById("faculty-login-form");
const msg = document.getElementById("login-msg");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const facultyId = document.getElementById("faculty-id").value.trim().toUpperCase();

  if (!facultyId) {
    msg.textContent = "⚠️ Please enter your Faculty ID.";
    msg.className = "text-yellow-600 font-medium";
    return;
  }

  msg.textContent = "⏳ Checking...";
  msg.className = "text-blue-600";

  try {
    // ✅ Correct Firestore path + correct field name
    const usersRef = collection(db, "artifacts/attendance-system-prod/public/data/users");
    const q = query(usersRef, where("role", "==", "Faculty"), where("id", "==", facultyId));
    const snap = await getDocs(q);

    


    if (snap.empty) {
      msg.textContent = "❌ Invalid Faculty ID. Please try again.";
      msg.className = "text-red-600 font-medium";
      return;
    }

    const faculty = snap.docs[0].data();
    console.log("✅ Faculty found:", faculty);

    // ✅ Store faculty session
    localStorage.setItem("facultySession", JSON.stringify(faculty));

    msg.textContent = `✅ Welcome ${faculty.name}! Redirecting...`;
    msg.className = "text-green-600 font-semibold";

    // Redirect to dashboard
    setTimeout(() => {
      window.location.href = "faculty-dashboard.html";
    }, 1200);

  } catch (err) {
    console.error("⚠️ Faculty login error:", err);
    msg.textContent = "⚠️ Error: " + (err.message || "Something went wrong.");
    msg.className = "text-red-600 font-medium";
  }
});
