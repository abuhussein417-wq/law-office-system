import { useState } from "react";
import {
  collection,
  getDocs,
  doc,
  setDoc,
  addDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";
import { serverTimestamp } from "firebase/firestore";
import { useAuth } from "../context/AuthContext";




export default function Backup() {
  const { t } = useTranslation();
const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [backupInfo, setBackupInfo] = useState(null);

  const createBackup = async () => {
    setLoading(true);

    try {
      const collections = [
        "clients",
        "cases",
        "sessions",
        "tasks",
        "users",
        "money",
        "notifications",
        "activity_logs",
        "ai_history",
        "caseFiles",
      ];

      const backup = {};

      for (const name of collections) {
        const data = await getDocs(collection(db, name));

        backup[name] = data.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));
      }

      setBackupInfo({
        date: new Date(),
        collections: collections.length,
      });

      await addDoc(collection(db, "system_backups"), {
        backup,
       createdAt: serverTimestamp()
      });
    await addDoc(collection(db, "activity_logs"), {
  action: "CREATE_BACKUP",
  entityType: "BACKUP",
  targetName: "System Backup",
  userName: user?.email || "Unknown User",
  userId: user?.uid || null,
  createdAt: serverTimestamp(),
});

      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: "application/json",
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");

      a.href = url;
      a.download = `backup-${Date.now()}.json`;
      a.click();

      URL.revokeObjectURL(url);

      alert(t("backupCreated"));
    } catch (error) {
      console.log(error);
      alert(t("backupFailed"));
    } finally {
      setLoading(false);
    }
  };

  const restoreBackup = async (event) => {
    const file = event.target.files[0];

    if (!file) return;

    const confirmRestore = window.confirm(
      "سيتم استبدال البيانات الحالية، هل أنت متأكد؟"
    );

    if (!confirmRestore) {
      event.target.value = "";
      return;
    }

    try {
      const text = await file.text();
      const backup = JSON.parse(text);

      for (const collectionName in backup) {
        const items = backup[collectionName];

        for (const item of items) {
          const { id, ...data } = item;

          await setDoc(doc(db, collectionName, id), data);
        }
      }
await addDoc(collection(db, "activity_logs"), {
  action: "RESTORE_BACKUP",
  entityType: "BACKUP",
  targetName: file.name,
  userName: user?.email || "Unknown User",
  userId: user?.uid || null,
  createdAt: serverTimestamp(),
});
      alert(t("backupRestored"));
    } catch (error) {
      console.log(error);
      alert(t("invalidBackup"));
    } finally {
      event.target.value = "";
    }
  };

  return (
    <div
      className="p-4 md:p-10"
      dir={i18n.language === "ar" ? "rtl" : "ltr"}
    >
      <h1 className="text-5xl font-bold mb-10">💾 {t("backup")}</h1>

      {backupInfo && (
        <div className="bg-blue-100 text-black p-5 rounded-2xl mb-8">
          <p>📅 آخر نسخة: {backupInfo.date.toLocaleString()}</p>
          <p>📦 عدد المجموعات: {backupInfo.collections}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow">
          <h2 className="text-3xl font-bold mb-5">{t("createBackup")}</h2>

          <button
            type="button"
            onClick={createBackup}
            disabled={loading}
            className="bg-green-600 text-white px-6 py-4 rounded-2xl disabled:opacity-60"
          >
            {loading ? t("creating") : `💾 ${t("downloadBackup")}`}
          </button>
    

          
        </div>

        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow">
          <h2 className="text-3xl font-bold mb-5">{t("restoreBackup")}</h2>

          <input
            type="file"
            accept=".json"
            onChange={restoreBackup}
            className="border p-4 rounded-2xl w-full"
          />
        </div>
      </div>
    </div>
  );
}