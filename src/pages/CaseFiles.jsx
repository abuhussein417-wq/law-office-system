import { useEffect, useState, useRef, useMemo } from "react";
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  deleteDoc,
  doc,
  serverTimestamp,
  addDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { logActivity } from "../utils/logActivity";
import i18n from "../i18n";
import { useLocation } from "react-router-dom";







const formatFileSize = (bytes) => {
  if (!bytes) return "غير معروف";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
};

const getFileIcon = (fileName) => {
  const ext = fileName?.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "pdf": return "📕";
    case "doc": case "docx": return "📘";
    case "xls": case "xlsx": return "📊";
    case "zip": return "🗄️";
    case "jpg": case "jpeg": case "png": return "🖼️";
    default: return "📄";
  }
};

export default function CaseFiles() {
  const { t } = useTranslation();
  const { permissions, user } = useAuth();
  const location = useLocation();
 const fromCalendar = !!location.state?.caseId;

  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [files, setFiles] = useState([]);
  const [cases, setCases] = useState([]);
  const [selectedCaseId, setSelectedCaseId] = useState("");
  const [filterCaseId, setFilterCaseId] = useState("");
  const [search, setSearch] = useState("");
  const fileInputRef = useRef(null);

  const [editingFile, setEditingFile] = useState(null);
const [editName, setEditName] = useState("");
const [editCaseId, setEditCaseId] = useState("");

const [savingEdit, setSavingEdit] = useState(false);
const [editCategory, setEditCategory] = useState("");
const [editDescription, setEditDescription] = useState("");
const [fileDescription, setFileDescription] = useState("");
const [fileCategory, setFileCategory] = useState("مستند قضية");
 console.log("Case ID =", location.state?.caseId);
console.log("Selected =", selectedCaseId);
console.log("Filter =", filterCaseId);
useEffect(() => {
  if (!location.state?.caseId) return;

  setSelectedCaseId(location.state.caseId);
  setFilterCaseId(location.state.caseId);

}, [location.state]);

  useEffect(() => {
    const unsubscribeCases = onSnapshot(collection(db, "cases"), (snapshot) => {
      setCases(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    const q = query(collection(db, "caseFiles"), orderBy("uploadedAt", "desc"));
    const unsubscribeFiles = onSnapshot(q, (snapshot) => {
      setFiles(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubscribeCases();
      unsubscribeFiles();
    };
  }, []);

  const caseFilesCount = useMemo(() => {
    return files.reduce((acc, file) => {
      acc[file.caseId] = (acc[file.caseId] || 0) + 1;
      return acc;
    }, {});
  }, [files]);

  const uploadFile = async () => {
    if (uploading) return;
    if (!selectedCaseId) return alert("يرجى اختيار قضية أولاً");
    if (!file) return alert(t("selectFileFirst"));

    const extension = file.name?.split(".")?.pop()?.toLowerCase() || "";
    const allowedExtensions = ["pdf", "doc", "docx", "xls", "xlsx", "zip", "jpg", "jpeg", "png"];
    if (!allowedExtensions.includes(extension)) return alert("نوع الملف غير مسموح");

    const isDuplicate = files.some((f) => f.caseId === selectedCaseId && f.name?.toLowerCase() === file.name?.toLowerCase());
    if (isDuplicate) { alert("يوجد ملف بنفس الاسم لهذه القضية"); return; }
    if (file?.size > 20 * 1024 * 1024) return alert("حجم الملف يجب ألا يتجاوز 20MB");

    try {
      setUploading(true);
      const selectedCase = cases.find(c => c.id === selectedCaseId);
      if (!selectedCase) { alert("القضية غير موجودة"); return; }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", "law-files");

      const response = await fetch("https://api.cloudinary.com/v1_1/dhx48zt1t/auto/upload", {
        method: "POST", body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Upload failed");

      const userName = user?.displayName || user?.email || "مستخدم";
    await addDoc(collection(db, "caseFiles"), {
  name: file.name,
  originalName: file.name,

  url: data.secure_url,
  publicId: data.public_id,

  type: file.type,
  mimeType: file.type,

  extension:
    file.name.split(".").pop()?.toLowerCase() || "",

  size: file.size,

  storage: "cloudinary",
  version: 1,
  isDeleted: false,

  caseId: selectedCaseId,
  clientId: selectedCase.clientId || "",
  caseNumber: selectedCase.caseNumber || "بدون رقم",
  clientName: selectedCase.clientName || "غير معروف",

  description: fileDescription,
  category: fileCategory,

  uploadedBy: userName,
  uploadedAt: serverTimestamp(),
});
      await logActivity(`تم رفع ملف ${file.name} للقضية ${selectedCase.caseNumber}`, userName);

      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
if (!fromCalendar) {
  setSelectedCaseId("");
}      alert(t("fileUploaded"));
      setFileDescription("");
setFileCategory("مستند قضية");
    } catch (error) { console.error(error); alert(error.message); } 
    finally { setUploading(false); }
  };

  const deleteFile = async (item) => {
    if (deletingId) return;
    if (!permissions?.canDeleteFiles) return alert("لا تملك صلاحية حذف الملفات");

    if (window.confirm(t("confirmDelete"))) {
      setDeletingId(item.id);
      try {
        const userName = user?.displayName || user?.email || "مستخدم";
        await deleteDoc(doc(db, "caseFiles", item.id));
        await logActivity(`تم حذف الملف ${item.name} من القضية ${item.caseNumber}`, userName);
      } finally { setDeletingId(null); }
    }
  };

  const filteredFiles = files.filter((f) => {
    const searchText = (search || "").toLowerCase().trim();
    return (
      (f.name || "").toLowerCase().includes(searchText) ||
      String(f.caseNumber || "").toLowerCase().includes(searchText) ||
      (f.uploadedBy || "").toLowerCase().includes(searchText) ||
      (f.clientName || "").toLowerCase().includes(searchText) ||
      (f.name?.split(".").pop() || "").toLowerCase().includes(searchText)
    );
  }).filter((f) => !filterCaseId || f.caseId === filterCaseId);

  const getCaseOrder = (caseNumber) => {
    const match = String(caseNumber || "").match(/(\d+)\s*\/\s*(\d+)/);
    if (!match) return 0;
    return Number(match[2]) * 100000 + Number(match[1]);
  };

  const sortedFiles = [...filteredFiles].sort((a, b) => {
    const caseCompare = getCaseOrder(a.caseNumber) - getCaseOrder(b.caseNumber);
    if (caseCompare !== 0) return caseCompare;
    return (b.uploadedAt?.seconds || 0) - (a.uploadedAt?.seconds || 0);
  });
const openEditModal = (item) => {
  setEditingFile(item);

  setEditName(item.name || "");
  setEditCaseId(item.caseId || "");

  setEditCategory(item.category || "");
  setEditDescription(item.description || "");
};

const saveEdit = async () => {
  if (!editingFile) return;

  try {
    setSavingEdit(true);

    const selectedCase = cases.find(
      (c) => c.id === editCaseId
    );

    await updateDoc(
  doc(db, "caseFiles", editingFile.id),
  {
    name: editName,

    caseId: editCaseId,
    clientId: selectedCase?.clientId || "",
    caseNumber: selectedCase?.caseNumber || "",
    clientName: selectedCase?.clientName || "",

    description: editDescription,
    category: editCategory,
  }
);
  
await logActivity(
  `تم تعديل الملف ${editName}`,
  user?.displayName || user?.email || "مستخدم"
);
    setEditingFile(null);

    alert("تم تعديل الملف بنجاح");
  } catch (error) {
    console.error(error);
    alert("فشل تعديل الملف");
  } finally {
    setSavingEdit(false);
  }
};
  if (!permissions?.canViewCaseFiles) return <div className="p-10 text-center dark:text-white">🚫 لا تملك صلاحية الوصول</div>;

  return (
    <div className="p-4 md:p-10" dir="rtl">
      <h1 className="text-4xl font-bold mb-10 dark:text-white">📁 {t("caseFiles")}</h1>

      {permissions?.canUploadFiles && (
        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow mb-10 border dark:border-gray-700">
          <select value={selectedCaseId} onChange={(e) => setSelectedCaseId(e.target.value)} className="w-full p-3 mb-4 border rounded-xl dark:bg-gray-800 dark:text-white">
            <option value="">اختر القضية للرفع...</option>
            {cases.map(c => <option key={c.id} value={c.id}>{c.caseNumber} - {c.clientName}</option>)}
          </select>
          <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.zip,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files[0])} className="mb-5 block dark:text-white" />
          <textarea
  value={fileDescription}
  onChange={(e) => setFileDescription(e.target.value)}
  placeholder="وصف الملف"
  className="w-full border p-3 rounded-xl mb-4 dark:bg-gray-800 dark:text-white"
/>

<select
  value={fileCategory}
  onChange={(e) => setFileCategory(e.target.value)}
  className="w-full border p-3 rounded-xl mb-4 dark:bg-gray-800 dark:text-white"
>
  <option>مستند قضية</option>
  <option>عقد</option>
  <option>مذكرة</option>
  <option>حكم</option>
  <option>إيصال</option>
  <option>مستند عميل</option>
  <option>أخرى</option>
</select>
          {file && <p className="text-sm text-gray-500 mb-4">الملف المختار: {file.name}</p>}
          <button onClick={uploadFile} disabled={uploading} className={`px-8 py-3 rounded-2xl text-white ${uploading ? "bg-gray-500 cursor-not-allowed" : "bg-black hover:bg-gray-800"}`}>
            {uploading ? t("uploading") : t("uploadFile")}
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-4 mb-6">
        <div className="bg-indigo-600 text-white px-6 py-3 rounded-2xl">إجمالي الملفات: {sortedFiles.length}</div>
        <div className="bg-emerald-600 text-white px-6 py-3 rounded-2xl">
           إجمالي المساحة: {(sortedFiles.reduce((sum, f) => sum + (f.size || 0), 0) / (1024 * 1024)).toFixed(2)} MB
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <input type="text" placeholder="بحث بالاسم أو رقم القضية أو العميل أو الامتداد..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full border p-4 rounded-2xl dark:bg-gray-800 dark:text-white" />
       
       {!fromCalendar && (

        <select 
        value={filterCaseId} onChange={(e) => setFilterCaseId(e.target.value)} className="w-full md:w-1/3 border p-4 rounded-2xl dark:bg-gray-800 dark:text-white">
          <option value="">كل القضايا</option>
          {cases.map(c => (
            <option key={c.id} value={c.id}>
              {c.caseNumber} ({caseFilesCount[c.id] || 0})
            </option>
          ))}
        </select>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {sortedFiles.length === 0 ? (
          <div className="col-span-full bg-white dark:bg-gray-900 p-8 rounded-3xl shadow text-center dark:text-white">لا توجد ملفات</div>
        ) : (
          sortedFiles.map((item) => (
            <div key={item.id} className="bg-white dark:bg-gray-900 p-5 rounded-3xl shadow border dark:border-gray-700 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-lg dark:text-white">{getFileIcon(item.name)} {item.name}</h3>
                <p className="text-xs text-gray-400 font-bold bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-md inline-block mt-1">
                  {item.name?.split(".").pop()?.toUpperCase() || "FILE"}
                </p>
                <p className="text-xs text-gray-500 mt-1">{formatFileSize(item.size)}</p>
                <p className="text-sm text-indigo-600 dark:text-indigo-400">⚖️ {item.caseNumber}</p>
                <p className="text-xs text-gray-500">👨‍💼 {item.clientName || "عميل قديم"}</p>
                  <p className="text-xs text-gray-500">
  🏷️ {item.category || "غير محدد"}
</p>

<p className="text-xs text-gray-500">
  📝 {item.description || "-"}
</p>

                <p className="text-xs text-gray-500">👤 {item.uploadedBy || "غير معروف"}</p>
                <p className="text-xs text-gray-500">📅 {item.uploadedAt?.toDate?.().toLocaleString("ar-EG")}</p>
                
                {item.name?.toLowerCase().endsWith(".pdf") && (
                   <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-red-600 text-sm block mt-2 underline">📕 {t("previewPDF")}</a>
                )}
                {["jpg", "jpeg", "png"].includes(item.name?.split(".").pop()?.toLowerCase()) && (
                  <a href={item.url} target="_blank" rel="noopener noreferrer">
                    <img loading="lazy" src={item.url} alt={item.name} className="w-20 h-20 object-cover rounded-lg mt-2 border cursor-pointer hover:scale-105 transition" />
                  </a>
                )}
                
                <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-blue-500 text-sm underline block mt-2">{t("openFile")}</a>
              </div>
             <div className="flex flex-col gap-2">
  <button
    onClick={() => openEditModal(item)}
    className="text-blue-500 hover:bg-blue-50 p-2 rounded-full"
  >
    ✏️
  </button>

  {permissions?.canDeleteFiles && (
    <button
      onClick={() => deleteFile(item)}
      disabled={deletingId === item.id}
      className={`text-red-500 hover:bg-red-50 p-2 rounded-full ${
        deletingId === item.id ? "opacity-50" : ""
      }`}
    >
      🗑️
    </button>
  )}
</div>
            </div>
          ))
        )}
      </div>
      {editingFile && (
  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
    <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl w-full max-w-md">
      <h2 className="text-2xl font-bold mb-4 dark:text-white">
        تعديل الملف
      </h2>

      <input
        type="text"
        value={editName}
        onChange={(e) => setEditName(e.target.value)}
        className="w-full border p-3 rounded-xl mb-4"
        placeholder="اسم الملف"
      />

      <select
  value={editCaseId}
  onChange={(e) => setEditCaseId(e.target.value)}
  className="w-full border p-3 rounded-xl mb-4"
>
  {cases.map((c) => (
    <option key={c.id} value={c.id}>
      {c.caseNumber} - {c.clientName}
    </option>
  ))}
</select>

<textarea
  value={editDescription}
  onChange={(e) => setEditDescription(e.target.value)}
  placeholder="وصف الملف"
  className="w-full border p-3 rounded-xl mb-4"
/>

<select
  value={editCategory}
  onChange={(e) => setEditCategory(e.target.value)}
  className="w-full border p-3 rounded-xl mb-4"
>
  <option>مستند قضية</option>
  <option>عقد</option>
  <option>مذكرة</option>
  <option>حكم</option>
  <option>إيصال</option>
  <option>مستند عميل</option>
  <option>أخرى</option>
</select>

<div className="flex gap-3">
        <button
          onClick={saveEdit}
          disabled={savingEdit}
          className="flex-1 bg-green-600 text-white p-3 rounded-xl"
        >
          حفظ
        </button>

        <button
          onClick={() => setEditingFile(null)}
          className="flex-1 bg-gray-500 text-white p-3 rounded-xl"
        >
          إلغاء
        </button>
      </div>
    </div>
  </div>
)}
    </div>
  );
}
