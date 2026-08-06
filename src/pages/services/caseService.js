import {
  addDoc,
  collection,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase";

export async function createCase(data) {
  const docRef = await addDoc(
    collection(db, "cases"),
    {
      ...data,
      createdAt: serverTimestamp(),
    }
  );

  return docRef.id;
}