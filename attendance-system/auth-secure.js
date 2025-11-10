// auth-secure.js
// Requires Firebase v11.6.1 in index.html and firebase-setup.js exporting { auth, db, DATA_ROOT }
import { auth, db, DATA_ROOT } from "./firebase-setup.js";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

/**
 * Password strength check
 * Returns { ok: boolean, message: string }
 * Rules: length >= 8, has uppercase, lowercase, digit, special
 */
export function checkPasswordStrength(pw) {
  if (!pw || pw.length < 8) return { ok: false, message: "Password must be at least 8 characters." };
  if (!/[a-z]/.test(pw)) return { ok: false, message: "Include a lowercase letter." };
  if (!/[A-Z]/.test(pw)) return { ok: false, message: "Include an uppercase letter." };
  if (!/[0-9]/.test(pw)) return { ok: false, message: "Include a number." };
  if (!/[^A-Za-z0-9]/.test(pw)) return { ok: false, message: "Include a special character." };
  return { ok: true, message: "Strong password." };
}

/**
 * Build synthetic email for Student/Faculty since we accept roll/id as identifier
 */
const synthStudentEmail = (roll) => `${encodeURIComponent(roll.toLowerCase())}@students.attendance.local`;
const synthFacultyEmail = (id) => `${encodeURIComponent(id.toLowerCase())}@faculty.attendance.local`;

/**
 * Register student - creates Firebase Auth account and Firestore profile
 * payload: { rollNumber, name, password, dept, section }
 */
export async function registerStudent(payload) {
  const { rollNumber, name, password, dept = "", section = "" } = payload;

  if (!rollNumber || !name || !password) throw new Error("Missing required fields.");
  const pwCheck = checkPasswordStrength(password);
  if (!pwCheck.ok) throw new Error(pwCheck.message);

  const email = synthStudentEmail(rollNumber);

  // Create auth user
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  const uid = cred.user.uid;

  // Create Firestore profile under DATA_ROOT/users with docId = uid (helps rules)
  const profile = {
    id: uid,
    role: "Student",
    rollNumber: rollNumber.toString(),
    name,
    email,
    dept,
    section,
    createdAt: new Date().toISOString()
  };

  await setDoc(doc(db, `${DATA_ROOT}/users`, uid), profile, { merge: true });

  return { uid, profile };
}

/**
 * Register faculty - similar to student
 * payload: { id, name, password, dept, section }
 */
export async function registerFaculty(payload) {
  const { id, name, password, dept = "", section = "" } = payload;
  if (!id || !name || !password) throw new Error("Missing required fields.");
  const pwCheck = checkPasswordStrength(password);
  if (!pwCheck.ok) throw new Error(pwCheck.message);

  const email = synthFacultyEmail(id);

  const cred = await createUserWithEmailAndPassword(auth, email, password);
  const uid = cred.user.uid;

  const profile = {
    id: uid,
    role: "Faculty",
    facultyId: id.toString(),
    name,
    email,
    dept,
    section,
    createdAt: new Date().toISOString()
  };

  await setDoc(doc(db, `${DATA_ROOT}/users`, uid), profile, { merge: true });
  return { uid, profile };
}

/**
 * Login
 * role: "Admin" | "Student" | "Faculty"
 * identifier: email (Admin) or roll/id for Student/Faculty
 * password: string
 *
 * returns user profile (from Firestore) if success.
 */
export async function loginUser(role, identifier, password) {
  let email;
  if (role === "Admin") {
    email = identifier; // actual email
  } else if (role === "Student") {
    email = synthStudentEmail(identifier);
  } else if (role === "Faculty") {
    email = synthFacultyEmail(identifier);
  } else {
    throw new Error("Invalid role");
  }

  const cred = await signInWithEmailAndPassword(auth, email, password);
  const uid = cred.user.uid;

  // fetch profile from Firestore
  const snap = await getDoc(doc(db, `${DATA_ROOT}/users`, uid));
  if (!snap.exists()) {
    // optional: sign out if no profile found (to avoid orphan auth)
    await signOut(auth);
    throw new Error("Profile not found. Contact admin.");
  }
  const profile = snap.data();
  return { uid, profile };
}

/**
 * Logout
 */
export async function logoutUser() {
  await signOut(auth);
}

/**
 * Get locally stored session (you can implement localStorage caching if you want)
 * For now we return null — app should use observeAuth to stay updated.
 */
export function getSession() {
  // app uses observeAuth instead; but provide compatibility
  return JSON.parse(localStorage.getItem("attendance_session") || "null");
}

/**
 * Observe Firebase auth state changes, and invoke callback with user object or null.
 * callback receives: { uid, profile } or null
 */
export function observeAuth(cb) {
  onAuthStateChanged(auth, async (user) => {
    if (!user) { cb(null); return; }
    try {
      const snap = await getDoc(doc(db, `${DATA_ROOT}/users`, user.uid));
      if (!snap.exists()) {
        cb(null);
      } else {
        cb({ uid: user.uid, profile: snap.data() });
      }
    } catch (err) {
      console.error("observeAuth error:", err);
      cb(null);
    }
  });
}
