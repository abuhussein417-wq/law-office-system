import { useEffect, useState } from "react";
import { collection, onSnapshot, deleteDoc, doc, query, orderBy, getDocs, addDoc, where } from "firebase/firestore";
import { db, auth } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { logActivity } from "../utils/logActivity";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";
import toast from "react-hot-toast";

// دوال مساعدة خارجية
const getTotalRecords = (data) =>
  Object.values(data || {}).reduce(
    (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
    0
  );

const getBackupSize = (data) => {
  const size = new Blob([JSON.stringify(data || {})]).size;
  return size >= 1024 * 1024 
    ? `${(size / (1024 * 1024)).toFixed(2)} MB` 
    : `${(size / 1024).toFixed(2)} KB`;
};

const restoreBackup = async (item) => {
  try {
    if (!item?.backup) {
      toast.error("النسخة الاحتياطية فارغة");
      return;
    }

    let restoredCount = 0;

    for (const [collectionName, records] of Object.entries(
      item.backup
    )) {
      if (!Array.isArray(records)) continue;

      for (const record of records) {
        try {
          const existing = await getDocs(
            query(
              collection(db, collectionName),
              where("__name__", "==", record.id)
            )
          );

          if (!existing.empty) continue;

          const { id, ...data } = record;

          await addDoc(
            collection(db, collectionName),
            data
          );

          restoredCount++;
        } catch (err) {
          console.error(
            "Restore Error:",
            collectionName,
            err
          );
        }
      }
    }

    await logActivity({
      action: "RESTORE_BACKUP",
      user: auth.currentUser,
      entityType: "BACKUP",
      targetId: item.id,
      targetName:
        item.metadata?.createdAt || item.id,
      details: {
        restoredRecords: restoredCount,
      },
    });

    toast.success(
      `تم استرجاع ${restoredCount} سجل`
    );
  } catch (error) {
    console.error(error);

    toast.error(
      "فشل استعادة النسخة الاحتياطية"
    );
  }
};

export default function BackupHistory() {
  const { t } = useTranslation();
  const { permissions } = useAuth();
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [hasError, setHasError] = useState(false);

  const processBackups = (docs) => {
    return docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        calculatedSize: getBackupSize(data.backup),
        calculatedRecords: getTotalRecords(data.backup)
      };
    });
  };

  useEffect(() => {
    const q = query(collection(db, "system_backups"), orderBy("createdAt", "desc"));
    
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setBackups(processBackups(snapshot.docs));
        setHasError(false);
        setLoading(false);
      },
      (error) => {
        console.error("فشل تحميل النسخ الاحتياطية:", error);
        setHasError(true);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const refreshBackups = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, "system_backups"), orderBy("createdAt", "desc"));
      const snapshot = await getDocs(q);
      setBackups(processBackups(snapshot.docs));
      setHasError(false);
      toast.success("تم تحديث قائمة النسخ الاحتياطية");
    } catch (error) {
      console.error("فشل تحديث النسخ الاحتياطية:", error);
      setHasError(true);
    } finally {
      setLoading(false);
    }
  };

  const downloadBackup = async (item) => {
    if (!item?.backup || Object.keys(item.backup).length === 0) {
      toast.error("النسخة الاحتياطية فارغة");
      return;
    }
    
    const fileDate = typeof item.metadata?.createdAt === "string"
      ? item.metadata.createdAt.replace(/[:.]/g, "-").replace("T", "_")
      : new Date().toISOString().replace(/[:.]/g, "-").replace("T", "_");

    const blob = new Blob([JSON.stringify({ metadata: item.metadata, backup: item.backup }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backup-${fileDate}.json`;
    a.click();
    URL.revokeObjectURL(url);

    await logActivity({
      action: "DOWNLOAD_BACKUP",
      user: auth.currentUser,
      entityType: "BACKUP",
      targetId: item.id,
      targetName: item.metadata?.createdAt || item.id,
    });
  };

  const deleteBackup = async (id) => {
    if (!window.confirm("هل تريد حذف سجل النسخة الاحتياطية؟")) return;
    try {
      setDeletingId(id);
      await deleteDoc(doc(db, "system_backups", id));
      toast.success("تم حذف النسخة الاحتياطية بنجاح");

      await logActivity({
        action: "DELETE_BACKUP",
        user: auth.currentUser,
        entityType: "BACKUP",
        targetId: id,
      });
    } catch (error) {
      console.error("فشل حذف النسخة الاحتياطية:", error);
      toast.error("فشل حذف النسخة الاحتياطية");
    } finally {
      setDeletingId(null);
    }
  };

  if (!permissions?.isSuperAdmin) {
    return <div className="p-10 text-center text-red-500">🚫 {t("accessDenied")}</div>;
  }

  if (loading && backups.length === 0) {
    return <div className="p-10 text-center dark:text-white">جاري التحميل...</div>;
  }

  return (
    <div className="p-4 md:p-10" dir={i18n.language === "ar" ? "rtl" : "ltr"}>
      <h1 className="text-5xl font-bold mb-6 dark:text-white">🗂️ {t("backupHistory")}</h1>
      
      {hasError && (
        <div className="mb-6 bg-red-100 text-red-700 px-4 py-3 rounded-xl">
          تعذر الاتصال بقاعدة البيانات
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-indigo-600 text-white p-5 rounded-3xl shadow">
          <h3 className="text-sm mb-2">إجمالي النسخ</h3>
          <p className="text-3xl font-bold">{backups.length}</p>
        </div>
        <div className="bg-green-600 text-white p-5 rounded-3xl shadow">
          <h3 className="text-sm mb-2">إجمالي السجلات</h3>
          <p className="text-3xl font-bold">
            {backups.reduce(
              (sum, b) => sum + b.calculatedRecords,
              0
            )}
          </p>
        </div>
        <div className="bg-orange-600 text-white p-5 rounded-3xl shadow">
          <h3 className="text-sm mb-2">أحدث نسخة</h3>
          <p className="text-3xl font-bold">
            {backups[0]?.createdAt?.toDate?.()
              ?.toLocaleDateString("ar-EG") || "-"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 mb-6">
        <button 
          onClick={refreshBackups}
          disabled={loading}
          className={`px-6 py-2 rounded-xl text-white transition ${loading ? "bg-gray-400 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700"}`}
        >
          {loading ? "جاري التحديث..." : "🔄 تحديث"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {backups.length === 0 ? (
          <div className="col-span-full bg-white dark:bg-gray-900 p-8 rounded-3xl shadow text-center dark:text-white">
            لا توجد نسخ احتياطية مسجلة
          </div>
        ) : (
          backups.map((item) => (
            <div key={item.id} className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow border dark:border-gray-700">
              <p className="mb-2 text-sm text-gray-500">👤 {item.metadata?.createdBy || "غير معروف"}</p>
              <p className="mb-2 font-bold dark:text-white">📅 {item.createdAt?.toDate ? item.createdAt.toDate().toLocaleString("ar-EG") : "غير متوفر"}</p>
              <p className="mb-2 text-sm dark:text-gray-300">🔖 الإصدار: {item.metadata?.version || "1.0.0"}</p>
              <p className="text-sm text-gray-400">📦 المجموعات: {Object.keys(item.backup || {}).length}</p>
              <p className="text-sm text-gray-400">📄 السجلات: {item.calculatedRecords.toLocaleString()}</p>
              <p className="mb-2 text-sm text-gray-400">💽 الحجم: {item.calculatedSize}</p>
              <p className="mb-4 text-sm text-gray-400">🧩 المحتويات: {Object.keys(item.backup || {}).join(" , ")}</p>

              <div className="flex gap-2">
                <button
                  onClick={() => restoreBackup(item)}
                  className="px-4 py-2 rounded-xl bg-yellow-500 text-white hover:bg-yellow-600"
                >
                  ♻️ استعادة
                </button>
                <button 
                  onClick={() => downloadBackup(item)} 
                  disabled={!item.backup || Object.keys(item.backup).length === 0} 
                  className={`px-4 py-2 rounded-xl flex-1 text-white transition ${
                    item.backup && Object.keys(item.backup).length > 0 
                      ? "bg-blue-600 hover:bg-blue-700" 
                      : "bg-gray-400 cursor-not-allowed"
                  }`}
                >
                  📥 تحميل
                </button>
                <button 
                  onClick={() => deleteBackup(item.id)} 
                  disabled={deletingId === item.id} 
                  className={`px-4 py-2 rounded-xl text-white transition ${deletingId === item.id ? "bg-gray-400 cursor-not-allowed" : "bg-red-600 hover:bg-red-700"}`}
                >
                  {deletingId === item.id ? "جاري الحذف..." : "🗑️ حذف"}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}