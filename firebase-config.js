// Firebase configuration and shared SDK exports.
// Fill in the placeholder values below with your Firebase project's web app config
// (Firebase Console -> Project settings -> Your apps -> Web app -> SDK setup and configuration).

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  increment,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js";

export const firebaseConfig = {
  apiKey: "AIzaSyAAB0oz_L-erYcEBoBHsSSs5uBbUyiJWG4",
  authDomain: "photoweddapp.firebaseapp.com",
  projectId: "photoweddapp",
  storageBucket: "photoweddapp.firebasestorage.app",
  messagingSenderId: "396501017088",
  appId: "1:396501017088:web:3f8a4235d8838cfebaaee5",
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const storage = getStorage(app);

export {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  increment,
  serverTimestamp,
  ref,
  uploadBytes,
  getDownloadURL,
};
