// ===========================================
// app.js - Main logic for Attendance System (Final Role-Based Version, Cleaned & Fixed)
// ===========================================

console.log("✅ app.js loaded successfully");

import { auth, db, DATA_ROOT } from './firebase-setup.js';
import { loginUser, logoutUser, observeAuth } from './auth-secure.js';
import { renderAttendanceGraph } from './attendance-graph.js';
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  doc,
  setDoc,
  getDocs
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// --- Toast Notifications ---
const notify = (msg, type = 'success') => {
  const el = document.createElement('div');
  el.className = `fixed top-4 right-4 z-50 p-3 rounded shadow text-white ${
    type === 'error' ? 'bg-red-600' : 'bg-green-600'
  }`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2500);
};

// --- Global vars ---
const appRoot = document.getElementById('app').querySelector('div');
let currentRole = null;
let currentUserData = null;

// --- Main render dispatcher ---
const render = () => {
  appRoot.innerHTML = '';
  if (!currentRole) {
    appRoot.innerHTML = renderRoleSelect();
    bindRoleSelect();
  } else if (currentRole === 'Admin' && currentUserData) {
    renderAdminDashboard();
  } else if (currentRole === 'Student' && currentUserData) {
    renderStudentDashboard();
  } else if (currentRole === 'Faculty' && currentUserData) {
    renderFacultyDashboard();
  } else {
    appRoot.innerHTML = renderAuthForms(currentRole);
    bindAuthForms(currentRole);
  }
};

// --- Home Role Select ---
const renderRoleSelect = () => `
  <div class="max-w-md mx-auto bg-white p-6 rounded-xl shadow border text-center">
    <h2 class="text-2xl font-bold text-indigo-700 mb-4">Select your role</h2>
    <div class="grid gap-3">
      <button id="role-admin" class="bg-indigo-600 text-white p-2 rounded">Admin</button>
      <button id="role-student" class="bg-green-600 text-white p-2 rounded">Student</button>
      <button id="role-faculty" class="bg-yellow-600 text-white p-2 rounded">Faculty</button>
    </div>
  </div>
`;

const bindRoleSelect = () => {
  document.getElementById('role-admin').onclick = () => { currentRole = 'Admin'; render(); };
  document.getElementById('role-student').onclick = () => { currentRole = 'Student'; render(); };
  document.getElementById('role-faculty').onclick = () => { currentRole = 'Faculty'; render(); };
};

// --- Auth Forms ---
const renderAuthForms = (role) => {
  if (role === 'Admin') {
    return `
      <div class="max-w-md mx-auto bg-white p-6 rounded-xl shadow">
        <h2 class="text-xl font-bold text-indigo-700 mb-4">Admin Login</h2>
        <form id="admin-login-form" class="space-y-3">
          <input id="admin-email" type="email" placeholder="Admin Email" class="w-full p-2 border rounded" required />
          <input id="admin-pass" type="password" placeholder="Password" class="w-full p-2 border rounded" required />
          <button class="w-full bg-indigo-600 text-white p-2 rounded">Login</button>
        </form>
        <button id="back-btn" class="mt-3 w-full text-sm text-indigo-600 underline">← Back</button>
      </div>
    `;
  }

  if (role === 'Student' || role === 'Faculty') {
    const idLabel = role === 'Student' ? 'Roll Number' : 'Faculty ID';
    const color = role === 'Student' ? 'green' : 'yellow';
    return `
      <div class="max-w-md mx-auto bg-white p-6 rounded-xl shadow">
        <h2 class="text-xl font-bold text-${color}-700 mb-4">${role} Login</h2>
        <form id="${role.toLowerCase()}-login-form" class="space-y-3">
          <input id="${role.toLowerCase()}-login-id" placeholder="${idLabel}" class="w-full p-2 border rounded" required />
          <button class="w-full bg-${color}-700 text-white p-2 rounded">Login (${role})</button>
        </form>
        <button id="back-btn" class="mt-3 w-full text-sm text-indigo-600 underline">← Back</button>
      </div>
    `;
  }
};

const bindAuthForms = (role) => {
  document.getElementById('back-btn').onclick = () => { currentRole = null; render(); };

  if (role === 'Admin') {
    document.getElementById('admin-login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('admin-email').value.trim();
      const pass = document.getElementById('admin-pass').value;
      try {
        const { profile } = await loginUser('Admin', email, pass);
        currentUserData = profile;
        notify(`Welcome, ${profile.name}`);
        render();
      } catch (err) { notify(err.message, 'error'); }
    });
  }

  if (role === 'Student' || role === 'Faculty') {
    document.getElementById(`${role.toLowerCase()}-login-form`).addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const idValue = document.getElementById(`${role.toLowerCase()}-login-id`).value.trim().toUpperCase();
        const usersRef = collection(db, `${DATA_ROOT}/users`);
        const field = role === 'Student' ? 'rollNumber' : 'facultyId';
        const q = query(usersRef, where(field, '==', idValue));
        const snap = await getDocs(q);

        if (snap.empty) {
          notify(`❌ ${role} not found. Check your ${field}.`, 'error');
          return;
        }

        currentUserData = snap.docs[0].data();
        currentRole = role;
        notify(`✅ Welcome ${currentUserData.name}`);
        render();
      } catch (err) {
        notify(err.message, 'error');
      }
    });
  }
};

// --- Dashboards ---
const header = (title) => `
  <div class="flex justify-between items-center mb-4 border-b pb-2">
    <h1 class="text-2xl font-bold text-indigo-700">${title}</h1>
    <button id="logout-btn" class="text-red-600 hover:text-red-800 font-medium">Logout</button>
  </div>
`;

const bindLogout = () => {
  document.getElementById('logout-btn').addEventListener('click', async () => {
    await logoutUser();
    currentUserData = null;
    currentRole = null;
    render();
  });
};

// --- Admin Dashboard ---
const renderAdminDashboard = () => {
  appRoot.innerHTML = `
    <div class="bg-white p-6 rounded-xl shadow">
      ${header('Admin Dashboard')}
      <p class="mb-2 text-gray-600">Welcome, ${currentUserData.name || 'Admin'} (${currentUserData.email})</p>

      <div class="grid md:grid-cols-2 gap-6 mt-6">
        <div class="p-4 border rounded-lg bg-gray-50">
          <h3 class="text-lg font-semibold text-green-700 mb-2">Upload Students Excel</h3>
          <input type="file" id="student-excel" accept=".xlsx, .xls" class="w-full p-2 border rounded mb-2" />
          <button id="upload-students-btn" class="w-full bg-green-600 text-white p-2 rounded">Upload Students</button>
          <p class="text-xs text-gray-500 mt-2">Columns: RollNumber, Name, Email, Dept, Section</p>
        </div>

        <div class="p-4 border rounded-lg bg-gray-50">
          <h3 class="text-lg font-semibold text-yellow-700 mb-2">Upload Faculty Excel</h3>
          <input type="file" id="faculty-excel" accept=".xlsx, .xls" class="w-full p-2 border rounded mb-2" />
          <button id="upload-faculty-btn" class="w-full bg-yellow-600 text-white p-2 rounded">Upload Faculty</button>
          <p class="text-xs text-gray-500 mt-2">Columns: ID, Name, Email, Dept, Section</p>
        </div>
      </div>
    </div>
  `;

  bindLogout();
  bindAdminExcelUploads();
};

// --- Student Dashboard ---
const renderStudentDashboard = () => {
  appRoot.innerHTML = `
    <div class="bg-white p-6 rounded-xl shadow">
      ${header('Student Dashboard')}
      <p>Welcome, ${currentUserData.name} (Roll: ${currentUserData.rollNumber})</p>
      <canvas id="attendanceChart" height="150"></canvas>
    </div>
  `;
  renderAttendanceGraph(currentUserData.id);
  bindLogout();
};

// --- Faculty Dashboard ---
const renderFacultyDashboard = () => {
  appRoot.innerHTML = `
    <div class="bg-white p-6 rounded-xl shadow">
      ${header('Faculty Dashboard')}
      <div class="mb-4 text-sm text-gray-600">
        <p><b>Name:</b> ${currentUserData.name}</p>
        <p><b>Faculty ID:</b> ${currentUserData.facultyId || currentUserData.id}</p>
        <p><b>Dept:</b> ${currentUserData.dept || 'N/A'} | <b>Section:</b> ${currentUserData.section || 'N/A'}</p>
      </div>

      <div class="mt-4 mb-2 flex justify-between items-center">
        <h3 class="text-lg font-semibold text-indigo-700">📋 Student List</h3>
        <button id="submit-attendance" class="bg-green-600 text-white px-4 py-2 rounded">Submit Attendance</button>
      </div>

      <div id="student-list" class="border rounded p-3 bg-gray-50 min-h-[200px] text-center text-gray-500">
        Loading students…
      </div>
    </div>
  `;
  bindLogout();
  loadFacultyStudents();
};

// --- Excel Uploads for Admin ---
function bindAdminExcelUploads() {
  document.getElementById('upload-students-btn').addEventListener('click', async () => {
    const file = document.getElementById('student-excel').files[0];
    if (!file) return notify('Please select a student Excel file', 'error');

    try {
      const data = await readExcel(file);
      let ok = 0;
      for (const row of data) {
        const roll = (row.RollNumber || '').trim().toUpperCase();
        if (!roll || !row.Name) continue;
        await setDoc(doc(db, `${DATA_ROOT}/users`, roll), {
          role: "Student",
          rollNumber: roll,
          name: row.Name,
          email: row.Email || `${roll}@students.local`,
          dept: row.Dept || "",
          section: row.Section || "",
          updatedAt: new Date().toISOString()
        }, { merge: true });
        ok++;
      }
      notify(`✅ ${ok} student records uploaded/updated.`);
    } catch (err) {
      notify('Error uploading students: ' + err.message, 'error');
    }
  });

  document.getElementById('upload-faculty-btn').addEventListener('click', async () => {
    const file = document.getElementById('faculty-excel').files[0];
    if (!file) return notify('Please select a faculty Excel file', 'error');

    try {
      const data = await readExcel(file);
      let ok = 0;
      for (const row of data) {
        const id = (row.ID || '').trim().toUpperCase();
        if (!id || !row.Name) continue;
        await setDoc(doc(db, `${DATA_ROOT}/users`, id), {
          role: "Faculty",
          facultyId: id,
          name: row.Name,
          email: row.Email || `${id}@faculty.local`,
          dept: row.Dept || "",
          section: row.Section || "",
          updatedAt: new Date().toISOString()
        }, { merge: true });
        ok++;
      }
      notify(`✅ ${ok} faculty records uploaded/updated.`);
    } catch (err) {
      notify('Error uploading faculty: ' + err.message, 'error');
    }
  });
}

// --- Utility: Read Excel ---
async function readExcel(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'binary' });
        const sheet = wb.SheetNames[0];
        const data = XLSX.utils.sheet_to_json(wb.Sheets[sheet]);
        resolve(data);
      } catch (err) { reject(err); }
    };
    reader.onerror = reject;
    reader.readAsBinaryString(file);
  });
}

// --- Faculty Load Students (no duplicates) ---
async function loadFacultyStudents() {
  const listDiv = document.getElementById('student-list');
  try {
    const q = query(
      collection(db, `${DATA_ROOT}/users`),
      where("role", "==", "Student"),
      where("section", "==", currentUserData.section || "")
    );
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      listDiv.innerHTML = `<p>No students found for section ${currentUserData.section}.</p>`;
      return;
    }
    const tempList = snapshot.docs.map(d => d.data());
    const uniqueMap = {};
    tempList.forEach(s => {
      const roll = (s.rollNumber || '').trim().toUpperCase();
      if (!uniqueMap[roll]) uniqueMap[roll] = s;
    });
    const students = Object.values(uniqueMap);
    renderStudentList(listDiv, students);
  } catch (err) {
    listDiv.innerHTML = `<p class="text-red-600">Error: ${err.message}</p>`;
  }
}

// --- Render Student List ---
function renderStudentList(container, students) {
  container.innerHTML = students.map(s => `
    <div class="flex justify-between items-center p-2 border-b hover:bg-green-50 rounded" data-id="${s.rollNumber}">
      <div>
        <p class="font-medium">${s.name}</p>
        <p class="text-xs text-gray-500">${s.rollNumber}</p>
      </div>
      <div class="flex gap-2">
        <button class="mark-btn bg-green-200 text-green-800 px-2 py-1 rounded" data-status="Present">Present</button>
        <button class="mark-btn bg-red-200 text-red-800 px-2 py-1 rounded" data-status="Absent">Absent</button>
      </div>
    </div>`).join("");

  container.querySelectorAll('.mark-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const div = e.target.closest('[data-id]');
      const status = e.target.dataset.status;
      div.querySelectorAll('.mark-btn').forEach(b => b.classList.remove('bg-green-600', 'bg-red-600', 'text-white'));
      e.target.classList.add(status === 'Present' ? 'bg-green-600' : 'bg-red-600', 'text-white');
      div.dataset.status = status;
    });
  });

  document.getElementById('submit-attendance').onclick = () => saveAttendance(students);
}

// --- Save Attendance ---
async function saveAttendance(students) {
  const listDiv = document.getElementById('student-list');
  const date = new Date().toISOString().slice(0, 10);
  const records = [];

  listDiv.querySelectorAll('[data-id]').forEach(row => {
    const roll = row.dataset.id;
    const name = students.find(s => s.rollNumber === roll)?.name || '';
    const status = row.dataset.status || 'Absent';
    records.push({ rollNumber: roll, name, status });
  });

  try {
    const docId = `${date}-${currentUserData.section}-${currentUserData.facultyId}`;
    await setDoc(doc(db, `${DATA_ROOT}/attendance`, docId), {
      date,
      section: currentUserData.section,
      facultyId: currentUserData.facultyId,
      records,
      submittedAt: new Date().toISOString(),
    });
    notify(`✅ Attendance saved for ${records.length} students.`);
  } catch (err) {
    notify('Error saving attendance: ' + err.message, 'error');
  }
}

// --- Auth observer ---
observeAuth(() => render());

// --- Initial render ---
render();
