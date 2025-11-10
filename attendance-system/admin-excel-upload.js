// ============================================
// ✅ admin-excel-upload.js (Final Stable Build)
// Prevents duplicates and updates existing users
// Compatible with Firebase v11.6.1
// ============================================

import {
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import {
  createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import {
  auth,
  db
} from "./firebase-setup.js";

const USERS_PATH = "artifacts/attendance-system-prod/public/data/users";

// 🔔 Simple notification helper
function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.textContent = message;
  toast.className = `fixed top-4 right-4 z-50 px-4 py-2 rounded-lg shadow-lg text-white text-sm ${
    type === "success" ? "bg-green-600" : "bg-red-600"
  }`;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

// 📘 Read Excel file and convert to JSON
const readExcelFile = (file) =>
  new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const wb = XLSX.read(data, { type: "array" });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet, { defval: "" });
        resolve(json);
      } catch (err) {
        reject(err);
      }
    };
    fr.onerror = reject;
    fr.readAsArrayBuffer(file);
  });

// 👤 Create Firebase Auth user (password = name)
const tryCreateAuth = async (email, password) => {
  if (!email || !password) return null;
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    return cred.user.uid;
  } catch (err) {
    if (err.code === "auth/email-already-in-use") {
      console.warn(`⚠️ Email already exists: ${email}`);
      return null;
    } else if (err.code === "auth/weak-password") {
      console.warn(`⚠️ Weak password for: ${email}`);
      return null;
    } else {
      console.error("Auth error:", err);
      return null;
    }
  }
};

// 🧾 Save or update Firestore document
const saveOrUpdateDoc = async (id, data) => {
  const ref = doc(db, `${USERS_PATH}/${id}`);
  const existing = await getDoc(ref);

  await setDoc(
    ref,
    {
      ...data,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  return existing.exists() ? "updated" : "added";
};

// 🧑‍🎓 Process Students
const processStudentRows = async (rows) => {
  let added = 0,
    updated = 0,
    failed = 0;

  for (const r of rows) {
    const rollNumber = (r.rollNumber || r.RollNumber || "").trim().toUpperCase();
    const name = (r.name || r.Name || "").trim();
    const email = (r.email || r.Email || "").trim();
    const dept = (r.dept || r.Dept || "").trim();
    const section = (r.section || r.Section || "").trim();

    if (!rollNumber || !name || !email) {
      failed++;
      continue;
    }

    try {
      await tryCreateAuth(email, name);
      const status = await saveOrUpdateDoc(rollNumber, {
        id: rollNumber,
        name,
        email,
        dept,
        section,
        role: "Student",
      });
      status === "added" ? added++ : updated++;
    } catch (err) {
      console.error("Student row error:", err);
      failed++;
    }
  }

  return { added, updated, failed };
};

// 👩‍🏫 Process Faculty
const processFacultyRows = async (rows) => {
  let added = 0,
    updated = 0,
    failed = 0;

  for (const r of rows) {
    const id = (r.id || r.ID || "").trim().toUpperCase();
    const name = (r.name || r.Name || "").trim();
    const email = (r.email || r.Email || "").trim();
    const dept = (r.dept || r.Dept || "").trim();
    const section = (r.section || r.Section || "").trim();

    if (!id || !name || !email) {
      failed++;
      continue;
    }

    try {
      await tryCreateAuth(email, name);
      const status = await saveOrUpdateDoc(id, {
        id,
        name,
        email,
        dept,
        section,
        role: "Faculty",
      });
      status === "added" ? added++ : updated++;
    } catch (err) {
      console.error("Faculty row error:", err);
      failed++;
    }
  }

  return { added, updated, failed };
};

// 📤 Initialize upload handlers
function initExcelUpload() {
  document.addEventListener("click", async (e) => {
    const target = e.target;

    // STUDENT UPLOAD
    if (target.id === "upload-student-excel-btn") {
      const input = document.getElementById("student-excel");
      if (!input.files.length)
        return showToast("⚠️ Please select a student Excel file!", "error");

      showToast("⏳ Uploading student data...");
      try {
        const rows = await readExcelFile(input.files[0]);
        const { added, updated, failed } = await processStudentRows(rows);
        showToast(
          `✅ Students processed: ${added} new, ${updated} updated, ${failed} failed.`
        );
        input.value = "";
      } catch (err) {
        console.error("Student upload error:", err);
        showToast("❌ Student upload failed.", "error");
      }
    }

    // FACULTY UPLOAD
    if (target.id === "upload-faculty-excel-btn") {
      const input = document.getElementById("faculty-excel");
      if (!input.files.length)
        return showToast("⚠️ Please select a faculty Excel file!", "error");

      showToast("⏳ Uploading faculty data...");
      try {
        const rows = await readExcelFile(input.files[0]);
        const { added, updated, failed } = await processFacultyRows(rows);
        showToast(
          `✅ Faculty processed: ${added} new, ${updated} updated, ${failed} failed.`
        );
        input.value = "";
      } catch (err) {
        console.error("Faculty upload error:", err);
        showToast("❌ Faculty upload failed.", "error");
      }
    }
  });

  console.log("✅ Excel upload initialized successfully.");
}

// 🏁 Run once DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initExcelUpload);
} else {
  initExcelUpload();
}
