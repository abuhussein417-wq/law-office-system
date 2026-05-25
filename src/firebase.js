import { initializeApp } from "firebase/app";

import {
  getFirestore,
} from "firebase/firestore";

import {
  getAuth,
} from "firebase/auth";

const firebaseConfig = {

  apiKey:
    "AIzaSyCaxJSNBpNiM0BGpiOrAlV1DTJI3yt-f3U",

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

  measurementId:
    "G-MC2CDK5E7Q",
};

const app =
  initializeApp(firebaseConfig);

export const db =
  getFirestore(app);

export const auth =
  getAuth(app);