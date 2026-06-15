import { initializeApp } from "firebase/app";

import {
  getAuth,
} from "firebase/auth";

import {
  getFirestore,
} from "firebase/firestore";

import {
  getStorage,
} from "firebase/storage";
import {
  getDoc,
  setDoc,
} from "firebase/firestore";
const firebaseConfig = {

  apiKey:
    "AIzaSyBcFPYMZqlKXvhtYVJtwU7F6tX23NToPtM",

  authDomain:
    "law-office-system-95c50.firebaseapp.com",

  projectId:
    "law-office-system-95c50",

  storageBucket:
    "law-office-system-95c50.firebasestorage.app",

  messagingSenderId:
    "934780396244",

  appId:
    "1:934780396244:web:3995e88eef9e1b95a39141",
};

const app =
  initializeApp(firebaseConfig);

export const auth =
  getAuth(app);

export const db =
  getFirestore(app);

export const storage =
  getStorage(app);

export default app;