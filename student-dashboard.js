import { db } from "./firebase-setup.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const student = JSON.parse(localStorage.getItem("studentSession"));
if (!student) window.location.href = "student-login.html";

document.getElementById("student-info").innerHTML = `
  <p><b>Name:</b> ${student.name}</p>
  <p><b>Roll Number:</b> ${student.rollNumber}</p>
  <p><b>Dept:</b> ${student.dept}</p>
  <p><b>Section:</b> ${student.section}</p>
`;

const attDiv = document.getElementById("attendance-records");

(async () => {
  try {
    const snap = await getDocs(collection(db, "artifacts/attendance-system-prod/public/data/attendance"));
    const rows = [];
    snap.forEach((doc) => {
      const att = doc.data();
      const rec = (att.records || []).find(r => r.rollNumber === student.rollNumber);
      if (rec) rows.push({ date: att.date, subject: att.subject || "N/A", status: rec.status });
    });

    if (!rows.length) {
      attDiv.innerHTML = `<p class="text-gray-500">No attendance records found yet.</p>`;
      return;
    }

    attDiv.innerHTML = `
      <h2 class="text-xl font-semibold mb-2">📊 Attendance Records</h2>
      <table class="w-full border text-sm">
        <thead><tr class="bg-gray-100"><th class="p-2">Date</th><th class="p-2">Subject</th><th class="p-2">Status</th></tr></thead>
        <tbody>
          ${rows.map(r => `<tr><td class="p-2">${r.date}</td><td class="p-2">${r.subject}</td><td class="p-2 ${r.status === 'Present' ? 'text-green-600' : 'text-red-600'}">${r.status}</td></tr>`).join("")}
        </tbody>
      </table>
    `;
  } catch (err) {
    attDiv.innerHTML = `<p class="text-red-600">Error loading attendance: ${err.message}</p>`;
  }
})();
