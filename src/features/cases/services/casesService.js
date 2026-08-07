import {
  collection,
  addDoc,
  getDoc,
  getDocs,
  deleteDoc,
  updateDoc,
  doc,
  serverTimestamp,
  onSnapshot,
  query,
  where,
  orderBy,
} from "firebase/firestore";
import { db } from "../../../firebase";

const CLOUDINARY_UPLOAD_URL = "https://api.cloudinary.com/v1_1/dhx48zt1t/auto/upload";
const CLOUDINARY_UPLOAD_PRESET = "law-files";

export function subscribeCasesData({
  onCases,
  onClients,
  onCaseFiles,
  onCasesError,
  onClientsError,
  onCaseFilesError,
}) {
  const unsubscribeCases = onSnapshot(
    query(collection(db, "cases"), orderBy("createdAt", "desc")),
    (snapshot) => {
      const casesData = snapshot.docs.map((docItem) => ({
        ...docItem.data(),
        id: docItem.id,
      }));
      onCases?.(casesData);
    },
    (error) => {
      onCasesError?.(error);
    }
  );

  const unsubscribeClients = onSnapshot(
    query(collection(db, "clients"), orderBy("createdAt", "desc")),
    (snapshot) => {
      const clientsData = snapshot.docs.map((docItem) => ({
        ...docItem.data(),
        id: docItem.id,
      }));
      onClients?.(clientsData);
    },
    (error) => {
      onClientsError?.(error);
    }
  );

  const unsubscribeCaseFiles = onSnapshot(
    collection(db, "caseFiles"),
    (snapshot) => {
      const counts = {};
      snapshot.forEach((docItem) => {
        const data = docItem.data();
        if (!data.caseId) return;
        counts[data.caseId] = (counts[data.caseId] || 0) + 1;
      });
      onCaseFiles?.({ size: snapshot.size, counts });
    },
    (error) => {
      onCaseFilesError?.(error);
    }
  );

  return () => {
    unsubscribeCases();
    unsubscribeClients();
    unsubscribeCaseFiles();
  };
}

export async function getCaseFilesByCaseId(caseId) {
  const filesSnapshot = await getDocs(
    query(collection(db, "caseFiles"), where("caseId", "==", caseId))
  );

  return filesSnapshot.docs.map((docItem) => ({
    id: docItem.id,
    ...docItem.data(),
  }));
}

export async function getCaseById(caseId) {
  const caseSnap = await getDoc(doc(db, "cases", caseId));
  if (!caseSnap.exists()) {
    return null;
  }

  return {
    id: caseSnap.id,
    ...caseSnap.data(),
  };
}

export async function uploadCaseFiles(files, { onProgress } = {}) {
  let completed = 0;
  const filePromises = files.map(async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    const response = await fetch(CLOUDINARY_UPLOAD_URL, {
      method: "POST",
      body: formData,
    });
    const data = await response.json();
    if (!response.ok) {
      console.error("Cloudinary Error:", data);
      throw new Error(data?.error?.message || "Cloudinary Upload Failed");
    }

    completed += 1;
    onProgress?.(Math.round((completed / files.length) * 100));

    return {
      name: file.name,
      url: data.secure_url,
      publicId: data.public_id,
      type: file.type,
      size: file.size,
      uploadedAt: new Date().toISOString(),
    };
  });

  return Promise.all(filePromises);
}

export async function createCaseDocument({
  clientId,
  clientName,
  caseNumber,
  caseType,
  court,
  status,
  sessionDate,
  notes,
}) {
  return addDoc(collection(db, "cases"), {
    clientId,
    clientName,
    caseNumber,
    caseType,
    court,
    status,
    sessionDate,
    notes,
    createdAt: serverTimestamp(),
  });
}

export async function createCaseFileDocument({
  file,
  caseId,
  caseNumber,
  clientId,
  clientName,
  category,
  uploadedBy,
}) {
  return addDoc(collection(db, "caseFiles"), {
    name: file.name,
    url: file.url,
    publicId: file.publicId,
    type: file.type,
    size: file.size || 0,
    caseId,
    caseNumber,
    clientId,
    clientName,
    description: "",
    category,
    uploadedBy,
    uploadedAt: serverTimestamp(),
  });
}

export async function createSessionForCase({
  caseId,
  clientId,
  clientName,
  caseNumber,
  court,
  sessionDate,
  status,
  notes,
}) {
  return addDoc(collection(db, "sessions"), {
    caseId,
    clientId,
    clientName,
    caseNumber,
    court,
    date: sessionDate || new Date().toISOString().split("T")[0],
    time: "",
    status,
    notes,
    createdAt: serverTimestamp(),
  });
}

export async function updateCaseDocument(caseId, payload) {
  return updateDoc(doc(db, "cases", caseId), payload);
}

export async function updateLinkedSession(caseId, payload) {
  const relatedSessionsSnapshot = await getDocs(
    query(collection(db, "sessions"), where("caseId", "==", caseId))
  );
  const relatedSession = relatedSessionsSnapshot.docs[0];

  if (!relatedSession) {
    return null;
  }

  await updateDoc(doc(db, "sessions", relatedSession.id), payload);
  return relatedSession;
}

export async function deleteCaseSessions(caseId) {
  const relatedSessionsSnapshot = await getDocs(
    query(collection(db, "sessions"), where("caseId", "==", caseId))
  );

  for (const session of relatedSessionsSnapshot.docs) {
    await deleteDoc(doc(db, "sessions", session.id));
  }

  return relatedSessionsSnapshot.docs;
}

export async function deleteCaseFiles(caseId) {
  const filesSnapshot = await getDocs(
    query(collection(db, "caseFiles"), where("caseId", "==", caseId))
  );

  for (const fileDoc of filesSnapshot.docs) {
    await deleteDoc(fileDoc.ref);
  }

  return filesSnapshot.docs;
}

export async function deleteCaseFileById(fileId) {
  return deleteDoc(doc(db, "caseFiles", fileId));
}

export async function deleteCaseDocument(caseId) {
  return deleteDoc(doc(db, "cases", caseId));
}

