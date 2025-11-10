import { auth } from "./firebase-setup.js";
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

const form = document.getElementById("admin-login-form");
const msg = document.getElementById("msg");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("email").value.trim();
  const pass = document.getElementById("password").value;

  msg.textContent = "Checking...";

  try {
    await signInWithEmailAndPassword(auth, email, pass);
    msg.textContent = "✅ Welcome, Admin!";
    setTimeout(() => (window.location.href = "admin-dashboard.html"), 800);
  } catch (err) {
    msg.textContent = "❌ " + err.message;
  }
});
