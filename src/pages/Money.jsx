import { useEffect, useState, useMemo } from "react";
import {
  collection,
  addDoc,
  deleteDoc,
  getDocs,
  doc,
  onSnapshot,
  updateDoc,
  serverTimestamp,
  query,
  orderBy,
} from "firebase/firestore";
import { db, auth } from "../firebase";

import { useAuth } from "../context/AuthContext";
import { exportMoneyExcel } from "../utils/exportMoneyExcel";
import { useTranslation } from "react-i18next";
import { logActivity } from "../utils/logActivity";
import {
  createGlobalNotification,
} from "../context/NotificationContext";

export default function Money() {
  const { role } = useAuth();
  const { t, i18n } = useTranslation();

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("income");
  const [money, setMoney] = useState([]);
  const [clients, setClients] = useState([]);
  const [cases, setCases] = useState([]);
  const [clientId, setClientId] = useState("");
  const [caseId, setCaseId] = useState("");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [editingItem, setEditingItem] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const unsubMoney = onSnapshot(query(collection(db, "money"), orderBy("date", "desc")), (snap) => setMoney(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    const unsubClients = onSnapshot(collection(db, "clients"), (snap) => setClients(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    const unsubCases = onSnapshot(collection(db, "cases"), (snap) => setCases(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    return () => { unsubMoney(); unsubClients(); unsubCases(); };
  }, []);

  const financeStats = useMemo(() => {
    let totalIncome = 0, totalExpense = 0, incomeCount = 0, expenseCount = 0, monthlyTransactions = 0, highestIncome = 0;
    const now = new Date();
    for (const item of money) {
      const amt = Number(item.amount || 0);
      if (item.type === "income") { totalIncome += amt; incomeCount++; if (amt > highestIncome) highestIncome = amt; }
      else { totalExpense += amt; expenseCount++; }
      const d = new Date(item.date);
      if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) monthlyTransactions++;
    }
    return { totalIncome, totalExpense, incomeCount, expenseCount, monthlyTransactions, highestIncome, balance: totalIncome - totalExpense, averageTransaction: money.length > 0 ? Math.round((totalIncome + totalExpense) / money.length) : 0 };
  }, [money]);

  const currencyFormatter = useMemo(() => new Intl.NumberFormat("ar-EG"), []);
  const formatCurrency = (val) => `${currencyFormatter.format(val)} ج.م`;

  const filteredMoney = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return money.filter((m) => {
      const text = `${m.title || ""} ${m.clientName || ""} ${m.caseNumber || ""} ${m.type || ""}`.toLowerCase();
      if (!text.includes(normalizedSearch)) return false;
      if (dateFrom && new Date(m.date) < new Date(dateFrom)) return false;
      if (dateTo) { const end = new Date(dateTo); end.setHours(23, 59, 59); if (new Date(m.date) > end) return false; }
      return true;
    });
  }, [money, search, dateFrom, dateTo]);

  const addMoney = async () => {
    if (actionLoading || !title.trim() || !Number(amount)) return;
    setActionLoading(true);
    try {
      const selectedClient = clients.find((c) => c.id === clientId);
      const selectedCase = cases.find((c) => c.id === caseId);
      const now = new Date();
      const docRef = await addDoc(collection(db, "money"), {
  title,
  amount: Number(amount), type, clientId, clientName: selectedClient?.name || "", caseId, caseNumber: selectedCase?.caseNumber || "", date: now.toISOString(), createdAt: serverTimestamp(), month: now.getMonth() + 1, year: now.getFullYear() });
      await logActivity({
  action:
    type === "income"
      ? "ADD_INCOME"
      : "ADD_EXPENSE",

  user: auth.currentUser,

  entityType: "MONEY",

  targetId: docRef.id,

  targetName: title,

  details: {
    amount,
    type,
    clientId,
    caseId,
  },
});
     clearForm();
     
await createGlobalNotification({
  title:
    type === "income"
      ? "إضافة إيراد"
      : "إضافة مصروف",

  message: `تم تسجيل حركة مالية: ${title}`,

  type: "MONEY",

  targetId: docRef.id,

  priority:
    Number(amount) >= 10000
      ? "high"
      : "normal",

  createdBy:
    auth.currentUser?.displayName ||
    auth.currentUser?.email ||
    "",

  createdById:
    auth.currentUser?.uid || "",
});
    } finally { setActionLoading(false); }
  };

  const updateMoney = async () => {
    if (actionLoading || !editingItem || !title.trim()) return;
    setActionLoading(true);
    try {
      const selectedClient = clients.find((c) => c.id === clientId);
      const selectedCase = cases.find((c) => c.id === caseId);
      await updateDoc(doc(db, "money", editingItem.id), { title, amount: Number(amount), type, clientId, clientName: selectedClient?.name || "", caseId, caseNumber: selectedCase?.caseNumber || "" });
     await logActivity({
  action: "UPDATE_MONEY_RECORD",
  user: auth.currentUser,
  entityType: "MONEY",
  targetId: editingItem.id,
  targetName: title,

  details: {
    amount,
    type,
    clientId,
    caseId,
  },
});
await createGlobalNotification({
  title: "تعديل حركة مالية",

  message: `تم تعديل الحركة المالية: ${title}`,

  type: "MONEY",

  targetId: editingItem.id,

  priority: "normal",

  createdBy:
    auth.currentUser?.displayName ||
    auth.currentUser?.email ||
    "",

  createdById:
    auth.currentUser?.uid || "",
});
    clearForm();
    } finally { setActionLoading(false); }
  };

  const deleteMoney = async (id) => {
    if (actionLoading || !window.confirm(t("confirmDelete"))) return;
    setActionLoading(true);
    try {
      const item = money.find((m) => m.id === id);
      await deleteDoc(doc(db, "money", id));
      await logActivity({
  action: "DELETE_MONEY_RECORD",
  user: auth.currentUser,
  entityType: "MONEY",
  targetId: id,
  targetName: item?.title || "",

  details: {
    amount: item?.amount,
    type: item?.type,
  },
});

await createGlobalNotification({
  title: "حذف حركة مالية",

  message: `تم حذف الحركة المالية: ${
    item?.title || ""
  }`,

  type: "MONEY",

  targetId: id,

  priority: "high",

  createdBy:
    auth.currentUser?.displayName ||
    auth.currentUser?.email ||
    "",

  createdById:
    auth.currentUser?.uid || "",
});
    } finally { setActionLoading(false); }
  };
const deleteAllMoney = async () => {
  if (!window.confirm("هل تريد حذف جميع الحركات المالية؟")) return;

  try {
    const snapshot = await getDocs(collection(db, "money"));

    await Promise.all(
      snapshot.docs.map((doc) => deleteDoc(doc.ref))
    );

    alert("✅ تم حذف جميع الحركات المالية");
  } catch (error) {
    console.error(error);
    alert("❌ فشل حذف الحركات المالية");
  }
};
  const clearForm = () => { setTitle(""); setAmount(""); setClientId(""); setCaseId(""); setType("income"); setEditingItem(null); };

  return (
    <div className="p-4 md:p-10" dir="rtl">
      <h1 className="text-4xl font-bold mb-10">💰 {t("money")}</h1>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        <div className="bg-green-500 text-white p-6 rounded-3xl shadow"><h2 className="text-lg">{t("income")}</h2><p className="text-2xl font-bold">{formatCurrency(financeStats.totalIncome)}</p></div>
        <div className="bg-red-500 text-white p-6 rounded-3xl shadow"><h2 className="text-lg">{t("expenses")}</h2><p className="text-2xl font-bold">{formatCurrency(financeStats.totalExpense)}</p></div>
        <div className="bg-black text-white p-6 rounded-3xl shadow"><h2 className="text-lg">{t("balance")}</h2><p className="text-2xl font-bold">{formatCurrency(financeStats.balance)}</p></div>
        <div className="bg-indigo-500 text-white p-6 rounded-3xl shadow"><h2 className="text-lg">📅 {t("thisMonth")}</h2><p className="text-2xl font-bold">{financeStats.monthlyTransactions}</p></div>
      </div>

      <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow mb-10 grid grid-cols-1 lg:grid-cols-3 gap-5">
        <select value={clientId} onChange={(e) => { setClientId(e.target.value); setCaseId(""); }} className="border p-4 rounded-2xl dark:bg-gray-800"><option value="">{t("selectClient")}</option>{clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select value={caseId} onChange={(e) => setCaseId(e.target.value)} className="border p-4 rounded-2xl dark:bg-gray-800"><option value="">اختر القضية</option>{cases.filter(c => !clientId || c.clientId === clientId).map(c => <option key={c.id} value={c.id}>{c.caseNumber}</option>)}</select>
        <input type="text" placeholder={t("transactionTitle")} value={title} onChange={(e) => setTitle(e.target.value)} className="border p-4 rounded-2xl" />
        <input type="number" placeholder={t("amount")} value={amount} onChange={(e) => setAmount(e.target.value)} className="border p-4 rounded-2xl" />
        <select value={type} onChange={(e) => setType(e.target.value)} className="border p-4 rounded-2xl dark:bg-gray-800"><option value="income">{t("incomeType")}</option><option value="expense">{t("expenseType")}</option></select>
        <button disabled={actionLoading} onClick={editingItem ? updateMoney : addMoney} className="bg-black text-white py-4 rounded-2xl disabled:opacity-50 lg:col-span-3">
          {editingItem ? "💾 حفظ التعديل" : t("addTransaction")}
        </button>
      </div>

      <div className="flex gap-4 mb-6">
  <button
    onClick={async () => {
      exportMoneyExcel(filteredMoney);

      await logActivity({
        action: "EXPORT_MONEY_EXCEL",
        user: auth.currentUser,
        entityType: "MONEY",
        targetName: "Money Report",
      });
    }}
    className="bg-green-600 text-white px-5 py-3 rounded-xl"
  >
    📊 تصدير Excel
  </button>

  
</div>
      <div className="space-y-4">
        {filteredMoney.map((item) => (
          <div key={item.id} className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow flex justify-between items-center">
            <div>
              <h3 className="text-lg font-bold">{item.title}</h3>
              <p className={item.type === "income" ? "text-green-500" : "text-red-500"}>{formatCurrency(item.amount)}</p>
            </div>
            {role === "admin" && (
              <div className="flex gap-3">
                <button onClick={() => { setEditingItem(item); setTitle(item.title); setAmount(item.amount); setType(item.type); setClientId(item.clientId); setCaseId(item.caseId); }} className="text-blue-500">✏️</button>
                <button onClick={() => deleteMoney(item.id)} className="text-red-500">🗑️</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}