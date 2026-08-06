import { collection, deleteDoc, getDocs } from "firebase/firestore";

import { db } from "../../firebase";

export function deleteCollection(collectionName) {
  return getDocs(collection(db, collectionName)).then((snapshot) =>
    Promise.all(snapshot.docs.map((doc) => deleteDoc(doc.ref)))
  );
}

export const SYSTEM_CLEANUP_ACTIONS = [
  {
    collectionName: "clients",
    labelKey: "clients",
    actionLabelKey: "deleteAllClients",
    delete: () => deleteCollection("clients"),
  },
  {
    collectionName: "cases",
    labelKey: "cases",
    actionLabelKey: "deleteAllCases",
    delete: () => deleteCollection("cases"),
  },
  {
    collectionName: "sessions",
    labelKey: "sessions",
    actionLabelKey: "deleteAllSessions",
    delete: () => deleteCollection("sessions"),
  },
  {
    collectionName: "tasks",
    labelKey: "tasks",
    actionLabelKey: "deleteAllTasks",
    delete: () => deleteCollection("tasks"),
  },
  {
    collectionName: "caseFiles",
    labelKey: "caseFiles",
    actionLabelKey: "deleteAllCaseFiles",
    delete: () => deleteCollection("caseFiles"),
  },
  {
    collectionName: "money",
    labelKey: "money",
    actionLabelKey: "deleteAllMoney",
    delete: () => deleteCollection("money"),
  },
  {
    collectionName: "notifications",
    labelKey: "notifications",
    actionLabelKey: "deleteAllNotifications",
    delete: () => deleteCollection("notifications"),
  },
  {
    collectionName: "activity_logs",
    labelKey: "activityLogs",
    actionLabelKey: "deleteAllActivityLogs",
    delete: () => deleteCollection("activity_logs"),
  },
  {
    collectionName: "backup_history",
    labelKey: "backupHistory",
    actionLabelKey: "deleteAllBackupHistory",
    delete: () => deleteCollection("backup_history"),
  },
  {
    collectionName: "ai_history",
    labelKey: "aiHistory",
    actionLabelKey: "deleteAllAIHistory",
    delete: () => deleteCollection("ai_history"),
  },
];

export const SYSTEM_CLEANUP_COLLECTION_NAMES = SYSTEM_CLEANUP_ACTIONS.map(
  ({ collectionName }) => collectionName
);

export const deleteClients = () => deleteCollection("clients");
export const deleteCases = () => deleteCollection("cases");
export const deleteSessions = () => deleteCollection("sessions");
export const deleteTasks = () => deleteCollection("tasks");
export const deleteCaseFiles = () => deleteCollection("caseFiles");
export const deleteMoney = () => deleteCollection("money");
export const deleteNotifications = () => deleteCollection("notifications");
export const deleteActivityLogs = () => deleteCollection("activity_logs");
export const deleteBackupHistory = () => deleteCollection("backup_history");
export const deleteAIHistory = () => deleteCollection("ai_history");

export async function resetDemoData() {
  for (const action of SYSTEM_CLEANUP_ACTIONS) {
    await action.delete();
  }
}
