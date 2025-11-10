import { db } from "./firebase-setup.js";
import {
  collection,
  query,
  where,
  getDocs,
  setDoc,
  doc,
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const faculty = JSON.parse(localStorage.getItem("facultySession"));
if (!faculty) window.location.href = "faculty-login.html";

const infoDiv = document.getElementById("faculty-info");
infoDiv.innerHTML = `
  <p><b>Name:</b> ${faculty.name}</p>
  <p><b>ID:</b> ${faculty.id}</p>
  <p><b>Dept:</b> ${faculty.dept}</p>
  <p><b>Section:</b> ${faculty.section}</p>
`;

const logout = document.getElementById("logout-btn");
logout.addEventListener("click", () => {
  localStorage.removeItem("facultySession");
  window.location.href = "faculty-login.html";
});

const listDiv = document.getElementById("student-list");
const status = document.getElementById("status");

let students = [];

(async () => {
  try {
    const q = query(
      collection(db, "artifacts/attendance-system-prod/public/data/users"),
      where("role", "==", "Student"),
      where("section", "==", faculty.section)
    );
    const snap = await getDocs(q);
    students = snap.docs.map((d) => ({ ...d.data(), status: "Absent" }));

    renderStudentList();
  } catch (err) {
    listDiv.textContent = "Error loading students: " + err.message;
  }
})();

function renderStudentList() {
  if (!students.length) {
    listDiv.textContent = "No students found in your section.";
    return;
  }

  listDiv.innerHTML = students
    .map(
      (s, i) => `
      <div class="flex justify-between items-center border-b py-2">
        <span>${s.rollNumber} - ${s.name}</span>
        <select data-index="${i}" class="border rounded p-1">
          <option value="Present">Present</option>
          <option value="Absent" selected>Absent</option>
        </select>
      </div>`
    )
    .join("");

  listDiv.querySelectorAll("select").forEach((sel) => {
    sel.addEventListener("change", (e) => {
      const idx = e.target.dataset.index;
      students[idx].status = e.target.value;
    });
  });
}

document.getElementById("submit-attendance").addEventListener("click", async () => {
  const subject = document.getElementById("subject").value.trim();
  const date = document.getElementById("date").value;
  if (!subject || !date) return (status.textContent = "⚠️ Enter both date and subject");

  try {
    const docId = `${faculty.section}_${date}_${subject}`;
    await setDoc(doc(db, "artifacts/attendance-system-prod/public/data/attendance", docId), {
      facultyId: faculty.id,
      section: faculty.section,
      date,
      subject,
      records: students.map((s) => ({
        rollNumber: s.rollNumber,
        name: s.name,
        status: s.status,
      })),
    });

    status.textContent = "✅ Attendance submitted successfully!";
  } catch (err) {
    status.textContent = "❌ Error submitting: " + err.message;
  }
});
