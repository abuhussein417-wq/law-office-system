import { initializeApp } from "firebase/app";

import { getAuth } from "firebase/auth";

import { getFirestore } from "firebase/firestore";

const firebaseConfig = {

  apiKey: "ضع apiKey هنا",

  authDomain:
    "law-office-system-95c50.firebaseapp.com",

  projectId:
    "law-office-system-95c50",

  storageBucket:
    "law-office-system-95c50.firebasestorage.app",

  messagingSenderId:
    "934780396244",

  appId:
    "1:934780396244:web:f86833ec199f7543a39141",
};

const app =
  initializeApp(firebaseConfig);

export const auth =
  getAuth(app);

export const db =
  getFirestore(app);