import { db, DATA_ROOT } from './firebase-setup.js';
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

export const renderAttendanceGraph = async (studentId) => {
  const ref = collection(db, `${DATA_ROOT}/attendance`);
  const snap = await getDocs(ref);

  const subjectData = {};
  snap.docs.forEach(d => {
    const data = d.data();
    const rec = (data.records || []).find(r => r.studentId === studentId);
    if (rec) {
      if (!subjectData[data.subject]) subjectData[data.subject] = { present: 0, total: 0 };
      subjectData[data.subject].total++;
      if (rec.status === "Present") subjectData[data.subject].present++;
    }
  });

  const labels = Object.keys(subjectData);
  const percentages = labels.map(s =>
    ((subjectData[s].present / subjectData[s].total) * 100).toFixed(1)
  );

  const ctx = document.getElementById("attendanceChart");
  if (!ctx) return;
  new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [{ data: percentages, label: "Attendance %", backgroundColor: "rgba(99,102,241,0.7)" }]
    },
    options: {
      scales: { y: { beginAtZero: true, max: 100 } },
      plugins: { legend: { display: false } }
    }
  });
};
