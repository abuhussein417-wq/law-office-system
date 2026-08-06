import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { db } from "../firebase";
import { auth } from "../firebase";
import { logActivity } from "../utils/logActivity";
import { useTranslation } from "react-i18next";

export default function ClientProfile() {
  const { id } = useParams();
const { t, i18n } = useTranslation();
const isArabic = i18n.language === "ar";
  const [loading, setLoading] = useState(true);
  const [client, setClient] = useState(null);
  const [cases, setCases] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [money, setMoney] = useState([]);
  const [activities, setActivities] = useState([]);
  
  // 👈 تم نقل هذه الحالة إلى داخل المكون لتجنب أخطاء React
  const [files, setFiles] = useState([]); 

  useEffect(() => {
  loadData();
}, [id]);
const [profileLogged, setProfileLogged] = useState(false);
useEffect(() => {
  if (!client?.id || profileLogged) return;

  const logView = async () => {
    await logActivity({
      action: "VIEW_CLIENT_PROFILE",
      user: auth.currentUser,
      entityType: "CLIENT",
      targetId: client.id,
      targetName: client.name,
    });

    setProfileLogged(true);
  };

  logView();
}, [client?.id, profileLogged]);
useEffect(() => {
  setProfileLogged(false);
}, [id]);
const loadData = async () => {
  try {
    // العميل
   const clientQuery = query(
  collection(db, "clients"),
  where("__name__", "==", id)
);

const clientsSnap = await getDocs(clientQuery);

const clientData = clientsSnap.empty
  ? null
  : {
      id: clientsSnap.docs[0].id,
      ...clientsSnap.docs[0].data(),
    };

setClient(clientData);
if (clientData) {
  setName(clientData.name || "");
  setPhone(clientData.phone || "");
  setNationalId(clientData.nationalId || "");
  setEmail(clientData.email || "");
  setAddress(clientData.address || "");
  setProfession(clientData.profession || "");
  setBirthDate(clientData.birthDate || "");
  setNationality(clientData.nationality || "");
  setNotes(clientData.notes || "");
}
    // القضايا
   
const casesQuery = query(
  collection(db, "cases"),
  where("clientId", "==", id)
);

const casesSnap = await getDocs(casesQuery);

const clientCases = casesSnap.docs.map((doc) => ({
  id: doc.id,
  ...doc.data(),
}));

setCases(clientCases);
   

    // الجلسات
   const sessionsQuery = query(
  collection(db, "sessions"),
  where("clientId", "==", id)
);

const sessionsSnap = await getDocs(sessionsQuery);

    const clientSessions = sessionsSnap.docs.map((doc) => ({
  id: doc.id,
  ...doc.data(),
}));

    setSessions(clientSessions);

    // الأموال
  const moneyQuery = query(
  collection(db, "money"),
  where("clientId", "==", id)
);


const moneySnap = await getDocs(moneyQuery);

const clientMoney = moneySnap.docs.map((doc) => ({
  id: doc.id,
  ...doc.data(),
}));

   

    setMoney(clientMoney);

    // الملفات
   
const filesQuery = query(
  collection(db, "caseFiles"),
  where("clientId", "==", id)
);

const filesSnap = await getDocs(filesQuery);

const clientFiles = filesSnap.docs.map((doc) => ({
  id: doc.id,
  ...doc.data(),
}));

setFiles(clientFiles);

    // النشاطات
   
const logsQuery = query(
  collection(db, "activity_logs"),
  where("entityType", "==", "CLIENT"),
  where("targetId", "==", id)
);

const logsSnap = await getDocs(logsQuery);

const clientLogs = logsSnap.docs.map((doc) => ({
  id: doc.id,
  ...doc.data(),
}));
   setActivities(
  clientLogs.sort(
    (a, b) =>
      (b.createdAt?.seconds || 0) -
      (a.createdAt?.seconds || 0)
  )
);
  } catch (error) {
    console.error(error);
  } finally {
    setLoading(false);
  }
};
  if (loading) {
    return (
      <div className="p-10 text-center">
⏳ {t("loading")}
      </div>
    );
  }
  if (!client) {
  return (
    <div className="p-10 text-center text-2xl">
❌ {t("clientNotFound")}
    </div>
  );
}
const actionLabels = {
  CREATE_CLIENT: "➕ إنشاء عميل",
  UPDATE_CLIENT: "✏️ تعديل بيانات العميل",
  DELETE_CLIENT: "🗑️ حذف العميل",
  VIEW_CLIENT_PROFILE: "👁️ فتح ملف العميل",
  VIEW_CLIENT_DETAILS: "📄 عرض تفاصيل العميل",

  CREATE_CASE: "⚖️ إنشاء قضية",
  UPDATE_CASE: "✏️ تعديل قضية",
  DELETE_CASE: "🗑️ حذف قضية",

  CREATE_SESSION: "📅 إنشاء جلسة",
  UPDATE_SESSION: "✏️ تعديل جلسة",
  DELETE_SESSION: "🗑️ حذف جلسة",

  CREATE_TASK: "📋 إنشاء مهمة",
  UPDATE_TASK: "✏️ تعديل مهمة",
  DELETE_TASK: "🗑️ حذف مهمة",

  CREATE_MONEY: "💰 إضافة حركة مالية",
  UPDATE_MONEY: "✏️ تعديل حركة مالية",
  DELETE_MONEY: "🗑️ حذف حركة مالية",

  LOGIN: "🔑 تسجيل الدخول",
  LOGOUT: "🚪 تسجيل الخروج",
};
  const totalMoney = money.reduce(
    (total, item) => total + Number(item.amount || 0),
    0
  );

  return (
    <div className="p-4 md:p-10" dir={isArabic ? "rtl" : "ltr"}>
      {/* بيانات العميل */}
      <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow mb-10">
  <h1 className="text-4xl font-bold mb-6">
    👤 {client?.name}
  </h1>

  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-lg">

    <p>
  📞 <strong>{t("phone")}:</strong> {client?.phone || "-"}
</p>

<p>
  🆔 <strong>{t("nationalId")}:</strong> {client?.nationalId || "-"}
</p>

<p>
  📧 <strong>{t("email")}:</strong> {client?.email || "-"}
</p>

<p>
  💼 <strong>{t("profession")}:</strong> {client?.profession || "-"}
</p>

<p>
  🌍 <strong>{t("nationality")}:</strong> {client?.nationality || "-"}
</p>

<p>
  🎂 <strong>{t("birthDate")}:</strong> {client?.birthDate || "-"}
</p>

  </div>

  <div className="mt-5">
    <p className="font-semibold">
📝 {t("notes")}
</p>

    <p className="text-gray-600 dark:text-gray-300">
      {client?.address || "-"}
    </p>
  </div>

  <div className="mt-5">
    <p className="font-semibold">
📝 {t("notes")}
</p>

    <p className="text-gray-600 dark:text-gray-300">
      {client?.notes || "-"}
    </p>
  </div>
</div>

     {/* الإحصائيات */}
<div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-10">

  <div className="bg-blue-100 p-6 rounded-3xl">
    <h2 className="font-bold mb-2">⚖️ {t("casesCount")}</h2>
    <p className="text-5xl font-bold">
      {cases.length}
    </p>
  </div>

  <div className="bg-green-100 p-6 rounded-3xl">
    <h2 className="font-bold mb-2">📅 {t("sessionsCount")}</h2>
    <p className="text-5xl font-bold">
      {sessions.length}
    </p>
  </div>

  <div className="bg-yellow-100 p-6 rounded-3xl">
    <h2 className="font-bold mb-2">💰 {t("fees")}</h2>
    <p className="text-5xl font-bold">
      {totalMoney.toLocaleString()}
    </p>
  </div>

  <div className="bg-purple-100 p-6 rounded-3xl">
    <h2 className="font-bold mb-2">
      🧾{t("financialOperations")}
    </h2>

    <p className="text-5xl font-bold">
      {money.length}
    </p>
  </div>

</div>
        

      {/* القضايا */}
      <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow mb-10">
        <h2 className="text-3xl font-bold mb-5">⚖️ القضايا</h2>
        {cases.length === 0 ? (
          <p>ل{t("noCases")}ا</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
  {cases.map((item) => (
    <div
      key={item.id}
      className="bg-gray-50 dark:bg-gray-800 rounded-2xl shadow p-5 border-r-4 border-blue-500"
    >
      <h3 className="text-xl font-bold mb-3">
         ⚖️ {t("caseNumber")} {item.caseNumber}
      </h3>

      <p className="mb-2">
        📂 <strong>{t("caseType")}:</strong> {item.caseType || "-"}
      </p>

      <p className="mb-2">
        🏛 <strong>{t("court")}:</strong> {item.court || "-"}
      </p>

      <p className="mb-2">
        📌 
<strong>{t("status")}:</strong> {item.status || "-"}
      </p>

      {item.description && (
        <p className="text-gray-600 dark:text-gray-300 mt-3">
          📝 {item.description}
        </p>
      )}
    </div>
  ))}
</div>
        )}
      </div>

      {/* الجلسات */}
      <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow mb-10">
        <h2 className="text-3xl font-bold mb-5">📅 {t("sessions")}</h2>
        {sessions.length === 0 ? (
          <p>{t("noSessions")}</p>
        ) : (
         <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
  {sessions.map((item) => (
    <div
      key={item.id}
      className="bg-gray-50 dark:bg-gray-800 rounded-2xl shadow p-5 border-r-4 border-green-500"
    >
      <h3 className="text-xl font-bold mb-3">
        📅 {t("session")} {item.date}
      </h3>

      <p className="mb-2">
  ⚖️ <strong>{t("caseNumber")}:</strong> {item.caseNumber || "-"}
</p>

<p className="mb-2">
  🏛 <strong>{t("court")}:</strong> {item.court || "-"}
</p>

<p className="mb-2">
  ⏰ <strong>{t("time")}:</strong> {item.time || "-"}
</p>

<p className="mb-2">
  📌 <strong>{t("status")}:</strong> {item.status}
</p>

      {item.notes && (
        <p className="text-gray-600 dark:text-gray-300 mt-3">
          📝 {item.notes}
        </p>
      )}
    </div>
  ))}
</div>
        )}
      </div>

      {/* ملفات العميل (تم فصلها بشكل صحيح) */}
      <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow mb-10">
        <h2 className="text-3xl font-bold mb-5">📁 {t("clientFiles")}</h2>
        {files.length === 0 ? (
          <p>ل{t("noFiles")}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {files.map((file) => (
              <div key={file.id} className="border p-4 rounded-2xl">
                <h3 className="font-bold mb-3">{file.name}</h3>
                <a
                  href={file.url}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-blue-600 text-white px-4 py-2 rounded-xl inline-block"
                >
                 {t("openFile")}
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
<div className="
  bg-white
  dark:bg-gray-900
  p-8
  rounded-3xl
  shadow
  mb-10
">

  <h2 className="
    text-3xl
    font-bold
    mb-5
  ">
💰 {t("financialRecord")}
  </h2>

  {money.length === 0 ? (

    <p>
💰 {t("financialRecord")}
    </p>

  ) : (

    money.map(
      (item) => (

        <div
          key={item.id}
          className="
            border-b
            py-4
          "
        >

          <p>
            📝 {item.title}
          </p>

          <p>
           💵 {Number(item.amount || 0).toLocaleString()} ج.م
          </p>

          <p>
            📌 {item.type}
          </p>

        </div>

      )
    )

  )}

</div>
      {/* سجل النشاطات */}
      <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow">
        <h2 className="text-3xl font-bold mb-5">📜 {t("activityLog")}</h2>
        {activities.length === 0 ? (
          <p>{t("noActivities")}</p>
        ) : (
          activities.map((item) => (
            <div
  key={item.id}
  className="border-b py-3 last:border-b-0"
>
              <p className="font-semibold text-lg">
  {actionLabels[item.action] || item.action}
</p>

{item.targetName && (
  <p className="text-sm text-blue-600">
    {item.targetName}
  </p>
)}
            <p className="text-sm text-gray-500">
  {item.userName || item.userEmail || t("unknownUser")}
</p>
{item.localTimestamp && (
  <p className="text-xs text-gray-400">
    {new Date(item.localTimestamp).toLocaleString("ar-EG")}
  </p>
)}
            </div>
          ))
        )}
      </div>
    </div>
  );
}