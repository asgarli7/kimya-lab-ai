// Firebase Firestore köməkçi modulu (opsional)
// Konfiqurasiyanı Firebase Console-dan əlavə edib aktivləşdirə bilərsiniz.

const STORAGE_KEY = "kimya_lab_mistakes_v1";

export function loadLocalMistakes() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveLocalMistake(item) {
  const list = loadLocalMistakes();
  list.unshift({ ...item, ts: new Date().toISOString() });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 30)));
  return list.slice(0, 30);
}

export function clearLocalMistakes() {
  localStorage.removeItem(STORAGE_KEY);
}

// Firestore ilə qoşmaq üçün nümunə:
// import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
// import { getFirestore, collection, addDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
export async function syncMistakeToFirestore(db, uid, item) {
  if (!db || !uid) return false;
  // await addDoc(collection(db, "users", uid, "mistakes"), item);
  return true;
}
