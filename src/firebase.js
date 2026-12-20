import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updateProfile 
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  addDoc, 
  getDoc,
  getDocs, 
  deleteDoc, 
  updateDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  serverTimestamp 
} from 'firebase/firestore';

// Default Firebase Configuration (replace with your keys from https://console.firebase.google.com/)
const fallbackConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const savedConfig = localStorage.getItem('kavya_firebase_config_v1');
export const firebaseConfig = savedConfig ? JSON.parse(savedConfig) : fallbackConfig;

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

/* =========================================================================
   FIRESTORE HELPERS FOR POEMS
   ========================================================================= */
export const POEMS_COLLECTION = 'poems';
export const USERS_COLLECTION = 'users';

// Submit a new poem
export async function submitPoemToFirestore({ title, content, author, authorEmail, authorUid, language, theme }) {
  return await addDoc(collection(db, POEMS_COLLECTION), {
    title,
    content,
    author,
    authorEmail,
    authorUid,
    language,
    theme,
    createdAt: serverTimestamp()
  });
}

// Admin: Delete a poem
export async function deletePoemFromFirestore(poemId) {
  const poemRef = doc(db, POEMS_COLLECTION, poemId);
  return await deleteDoc(poemRef);
}

// Admin: Terminate / Deactivate a user
export async function terminateUserInFirestore(userId) {
  const userRef = doc(db, USERS_COLLECTION, userId);
  return await updateDoc(userRef, {
    status: 'terminated',
    terminatedAt: serverTimestamp()
  });
}

// Admin: Restore a user
export async function restoreUserInFirestore(userId) {
  const userRef = doc(db, USERS_COLLECTION, userId);
  return await updateDoc(userRef, {
    status: 'active',
    restoredAt: serverTimestamp()
  });
}
