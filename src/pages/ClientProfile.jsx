import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { auth } from "../firebase";
import { logActivity } from "../utils/logActivity";

export default function ClientProfile() {
  const { id } = useParams();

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
    const clientsSnap = await getDocs(collection(db, "clients"));

    const clientData = clientsSnap.docs
      .map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }))
      .find((item) => item.id === id);

    setClient(clientData);

    // القضايا
    const casesSnap = await getDocs(collection(db, "cases"));

    const clientCases = casesSnap.docs
      .map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }))
      .filter((item) => item.clientId === id);

    setCases(clientCases);

    const caseIds = clientCases.map((item) => item.id);

    // الجلسات
    const sessionsSnap = await getDocs(collection(db, "sessions"));

    const clientSessions = sessionsSnap.docs
      .map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }))
      .filter(
        (item) =>
          item.clientId === id ||
          caseIds.includes(item.caseId)
      );

    setSessions(clientSessions);

    // الأموال
    const moneySnap = await getDocs(collection(db, "money"));

    const clientMoney = moneySnap.docs
      .map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }))
      .filter((item) => item.clientId === id);

    setMoney(clientMoney);

    // الملفات
    const filesSnap = await getDocs(collection(db, "caseFiles"));

    const clientFiles = filesSnap.docs
      .map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }))
      .filter((file) =>
        caseIds.includes(file.caseId)
      );

    setFiles(clientFiles);

    // النشاطات
    const logsSnap = await getDocs(
      collection(db, "activity_logs")
    );

    const clientLogs = logsSnap.docs
      .map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }))
      .filter(
        (item) =>
          item.entityType === "CLIENT" &&
          item.targetId === id
      );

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
        ⏳ جاري التحميل...
      </div>
    );
  }
  if (!client) {
  return (
    <div className="p-10 text-center text-2xl">
      ❌ العميل غير موجود
    </div>
  );
}

  const totalMoney = money.reduce(
    (total, item) => total + Number(item.amount || 0),
    0
  );

  return (
    <div className="p-4 md:p-10" dir="rtl">
      {/* بيانات العميل */}
      <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow mb-10">
        <h1 className="text-4xl font-bold mb-4">👤 {client?.name}</h1>
        <p className="mb-2">📞 {client?.phone}</p>
        <p>📝 {client?.notes}</p>
      </div>

     {/* الإحصائيات */}
<div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-10">

  <div className="bg-blue-100 p-6 rounded-3xl">
    <h2 className="font-bold mb-2">⚖️ القضايا</h2>
    <p className="text-5xl font-bold">
      {cases.length}
    </p>
  </div>

  <div className="bg-green-100 p-6 rounded-3xl">
    <h2 className="font-bold mb-2">📅 الجلسات</h2>
    <p className="text-5xl font-bold">
      {sessions.length}
    </p>
  </div>

  <div className="bg-yellow-100 p-6 rounded-3xl">
    <h2 className="font-bold mb-2">💰 الأتعاب</h2>
    <p className="text-5xl font-bold">
      {totalMoney.toLocaleString()}
    </p>
  </div>

  <div className="bg-purple-100 p-6 rounded-3xl">
    <h2 className="font-bold mb-2">
      🧾 العمليات المالية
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
          <p>لا توجد قضايا</p>
        ) : (
          cases.map((item) => (
            <div key={item.id} className="border-b py-4">
              <p>رقم القضية: {item.caseNumber}</p>
              <p>النوع: {item.caseType}</p>
              <p>المحكمة: {item.court}</p>
              <p>الحالة: {item.status}</p>
            </div>
          ))
        )}
      </div>

      {/* الجلسات */}
      <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow mb-10">
        <h2 className="text-3xl font-bold mb-5">📅 الجلسات</h2>
        {sessions.length === 0 ? (
          <p>لا توجد جلسات</p>
        ) : (
          sessions.map((item) => (
            <div key={item.id} className="border-b py-4">
              <p>التاريخ: {item.date}</p>
              <p>الحالة: {item.status}</p>
              <p>{item.notes}</p>
            </div>
          ))
        )}
      </div>

      {/* ملفات العميل (تم فصلها بشكل صحيح) */}
      <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow mb-10">
        <h2 className="text-3xl font-bold mb-5">📁 ملفات العميل</h2>
        {files.length === 0 ? (
          <p>لا توجد ملفات</p>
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
                  فتح الملف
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
    💰 السجل المالي
  </h2>

  {money.length === 0 ? (

    <p>
      لا توجد عمليات مالية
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
            💵 {item.amount}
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
        <h2 className="text-3xl font-bold mb-5">📜 سجل النشاطات</h2>
        {activities.length === 0 ? (
          <p>لا توجد نشاطات</p>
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
  {item.userName || item.userEmail || "مستخدم غير معروف"}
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