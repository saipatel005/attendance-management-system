import { db } from "./firebase-setup.js";
import { collection, setDoc, doc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

function showStatus(msg, type = "info") {
  const status = document.getElementById("status");
  status.textContent = msg;
  status.className = type === "error" ? "text-red-600" : "text-green-600";
}

function parseExcel(file, callback) {
  const reader = new FileReader();
  reader.onload = (e) => {
    const workbook = XLSX.read(e.target.result, { type: "binary" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(sheet);
    callback(data);
  };
  reader.readAsBinaryString(file);
}

document.getElementById("upload-student").addEventListener("click", async () => {
  const file = document.getElementById("student-excel").files[0];
  if (!file) return showStatus("Please select a student Excel file", "error");

  parseExcel(file, async (data) => {
    let success = 0;
    for (const row of data) {
      try {
        await setDoc(doc(collection(db, "artifacts/attendance-system-prod/public/data/users"), row.rollNumber), {
          ...row,
          role: "Student",
        });
        success++;
      } catch {
        console.error("Error adding student:", row);
      }
    }
    showStatus(`${success} students uploaded successfully!`);
  });
});

document.getElementById("upload-faculty").addEventListener("click", async () => {
  const file = document.getElementById("faculty-excel").files[0];
  if (!file) return showStatus("Please select a faculty Excel file", "error");

  parseExcel(file, async (data) => {
    let success = 0;
    for (const row of data) {
      try {
        await setDoc(doc(collection(db, "artifacts/attendance-system-prod/public/data/users"), row.id), {
          ...row,
          role: "Faculty",
        });
        success++;
      } catch {
        console.error("Error adding faculty:", row);
      }
    }
    showStatus(`${success} faculty uploaded successfully!`);
  });
});
