import { useEffect, useState } from "react";
import { collection, addDoc, deleteDoc, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { PieChart, Pie, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { db, auth } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { exportMoneyExcel } from "../utils/exportMoneyExcel";
import { useTranslation } from "react-i18next";
import { logActivity } from "../utils/logActivity";
import { createNotification } from "../context/NotificationContext";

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

  useEffect(() => {
    const unsubMoney = onSnapshot(collection(db, "money"), (snap) => setMoney(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    const unsubClients = onSnapshot(collection(db, "clients"), (snap) => setClients(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    const unsubCases = onSnapshot(collection(db, "cases"), (snap) => setCases(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    return () => { unsubMoney(); unsubClients(); unsubCases(); };
  }, []);

  useEffect(() => {
    if (!auth.currentUser) return;

    logActivity({
      action: "VIEW_MONEY_PAGE",
      user: auth.currentUser,
      entityType: "MONEY",
      targetName: "Finance Module",
    });
  }, []);

  const clearForm = () => {
    setTitle("");
    setAmount("");
    setClientId("");
    setCaseId("");
    setType("income");
    setEditingItem(null);
  };

  const addMoney = async () => {
    if (!title.trim() || !Number(amount)) {
      alert("أدخل البيانات المطلوبة");
      return;
    }
    const selectedClient = clients.find((c) => c.id === clientId);
    const selectedCase = cases.find((c) => c.id === caseId);
    const now = new Date();

    await addDoc(collection(db, "money"), {
      title,
      amount: Number(amount),
      type,
      clientId,
      clientName: selectedClient?.name || "",
      caseId,
      caseNumber: selectedCase?.caseNumber || "",
      date: now.toISOString(),
      createdAt: Date.now(),
      month: now.getMonth() + 1,
      year: now.getFullYear(),
    });

    await logActivity({
      action: type === "income" ? "ADD_INCOME" : "ADD_EXPENSE",
      user: auth.currentUser,
      entityType: "MONEY",
      targetName: title,
      details: {
        amount: Number(amount),
        type,
        clientName: selectedClient?.name || "",
        caseNumber: selectedCase?.caseNumber || "",
      },
    });

    await createNotification({
      userId: auth.currentUser?.uid,
      message:
        type === "income"
          ? `تم تسجيل إيراد جديد: ${title}`
          : `تم تسجيل مصروف جديد: ${title}`,
      type: "MONEY",
    });

    clearForm();
  };

  const updateMoney = async () => {
    if (!title.trim() || Number(amount) <= 0) {
      alert("أدخل البيانات المطلوبة");
      return;
    }
    if (!editingItem) return;
    const selectedClient = clients.find((c) => c.id === clientId);
    const selectedCase = cases.find((c) => c.id === caseId);

    await updateDoc(doc(db, "money", editingItem.id), {
      title,
      amount: Number(amount),
      type,
      clientId,
      clientName: selectedClient?.name || "",
      caseId,
      caseNumber: selectedCase?.caseNumber || "",
    });

    await logActivity({
      action: "UPDATE_MONEY_RECORD",
      user: auth.currentUser,
      entityType: "MONEY",
      targetId: editingItem.id,
      targetName: title,
    });

    await createNotification({
      userId: auth.currentUser?.uid,
      message: `تم تعديل حركة مالية: ${title}`,
      type: "MONEY",
    });

    clearForm();
  };

  const deleteMoney = async (id) => {
    const item = money.find((m) => m.id === id);

    if (window.confirm(t("confirmDelete"))) {
      await deleteDoc(doc(db, "money", id));

      await logActivity({
        action: "DELETE_MONEY_RECORD",
        user: auth.currentUser,
        entityType: "MONEY",
        targetId: id,
        targetName: item?.title || "",
      });

      await createNotification({
        userId: auth.currentUser?.uid,
        message: `تم حذف حركة مالية: ${item?.title}`,
        type: "MONEY",
      });
    }
  };

  const totalIncome = money.filter((i) => i.type === "income").reduce((a, b) => a + Number(b.amount || 0), 0);
  const totalExpense = money.filter((i) => i.type === "expense").reduce((a, b) => a + Number(b.amount || 0), 0);
  const incomeCount = money.filter((m) => m.type === "income").length;
  const expenseCount = money.filter((m) => m.type === "expense").length;
  const balance = totalIncome - totalExpense;
  const averageTransaction = money.length > 0 ? Math.round((totalIncome + totalExpense) / money.length) : 0;
  const monthlyTransactions = money.filter((m) => {
    const date = new Date(m.date);
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }).length;
  const highestIncome = money
    .filter((m) => m.type === "income")
    .reduce((max, m) => Math.max(max, Number(m.amount || 0)), 0);

  const formatCurrency = (val) => new Intl.NumberFormat("ar-EG").format(val) + " ج.م";

  const filteredMoney = money
    .filter((m) => {
      const text = `${m.title || ""} ${m.clientName || ""} ${m.caseNumber || ""} ${m.type || ""}`.toLowerCase();
      if (!text.includes(search.toLowerCase())) return false;
      if (dateFrom && new Date(m.date) < new Date(dateFrom)) return false;
      if (dateTo) {
        const endDate = new Date(dateTo);
        endDate.setHours(23, 59, 59, 999);
        if (new Date(m.date) > endDate) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div className="p-4 md:p-10" dir={i18n.language === "ar" ? "rtl" : "ltr"}>
      <h1 className="text-4xl font-bold mb-10">💰 {t("money")}</h1>

      {/* الكروت الإحصائية */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        <div className="bg-green-500 text-white p-6 rounded-3xl shadow"><h2 className="text-lg mb-1">{t("income")}</h2><p className="text-2xl font-bold">{formatCurrency(totalIncome)}</p></div>
        <div className="bg-red-500 text-white p-6 rounded-3xl shadow"><h2 className="text-lg mb-1">{t("expenses")}</h2><p className="text-2xl font-bold">{formatCurrency(totalExpense)}</p></div>
        <div className="bg-black text-white p-6 rounded-3xl shadow"><h2 className="text-lg mb-1">{t("balance")}</h2><p className="text-2xl font-bold">{formatCurrency(balance)}</p></div>
        <div className="bg-blue-500 text-white p-6 rounded-3xl shadow"><h2 className="text-lg mb-1">إيرادات</h2><p className="text-2xl font-bold">{incomeCount}</p></div>
        <div className="bg-orange-500 text-white p-6 rounded-3xl shadow"><h2 className="text-lg mb-1">مصروفات</h2><p className="text-2xl font-bold">{expenseCount}</p></div>
        <div className="bg-purple-500 text-white p-6 rounded-3xl shadow"><h2 className="text-lg mb-1">متوسط العملية</h2><p className="text-2xl font-bold">{formatCurrency(averageTransaction)}</p></div>
        <div className="bg-indigo-500 text-white p-6 rounded-3xl shadow"><h2 className="text-lg mb-1">📅 معاملات هذا الشهر</h2><p className="text-2xl font-bold">{monthlyTransactions}</p></div>
        <div className="bg-teal-500 text-white p-6 rounded-3xl shadow"><h2 className="text-lg mb-1">📈 أعلى إيراد</h2><p className="text-2xl font-bold">{formatCurrency(highestIncome)}</p></div>
      </div>

      {/* نموذج الإضافة */}
      <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow mb-10 grid grid-cols-1 lg:grid-cols-3 gap-5">
        <select value={clientId} onChange={(e) => { setClientId(e.target.value); setCaseId(""); }} className="border p-4 rounded-2xl dark:bg-gray-800"><option value="">{t("selectClient")}</option>{clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select value={caseId} onChange={(e) => setCaseId(e.target.value)} className="border p-4 rounded-2xl dark:bg-gray-800"><option value="">اختر القضية</option>{cases.filter(c => !clientId || c.clientId === clientId).map(c => <option key={c.id} value={c.id}>{c.caseNumber} - {c.subject || ""}</option>)}</select>
        <input type="text" placeholder={t("transactionTitle")} value={title} onChange={(e) => setTitle(e.target.value)} className="border p-4 rounded-2xl" />
        <input type="number" placeholder={t("amount")} value={amount} onChange={(e) => setAmount(e.target.value)} className="border p-4 rounded-2xl" />
        <select value={type} onChange={(e) => setType(e.target.value)} className="border p-4 rounded-2xl dark:bg-gray-800"><option value="income">{t("incomeType")}</option><option value="expense">{t("expenseType")}</option></select>
        <button onClick={editingItem ? updateMoney : addMoney} className="bg-black text-white py-4 rounded-2xl hover:bg-gray-800 lg:col-span-3">
          {editingItem ? "💾 حفظ التعديل" : t("addTransaction")}
        </button>
        {editingItem && (
          <button onClick={clearForm} className="bg-gray-300 text-black py-4 rounded-2xl hover:bg-gray-400 lg:col-span-3">{t("cancel")}</button>
        )}
      </div>

      {/* الرسم البياني وقائمة العمليات */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow h-80">
          <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={[{name: t("income"), value: totalIncome, color: "#22c55e"}, {name: t("expenses"), value: totalExpense, color: "#ef4444"}]} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80}>{[{color: "#22c55e"}, {color: "#ef4444"}].map((e, i) => <Cell key={i} fill={e.color} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>
        </div>
        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="border p-3 rounded-2xl"
              placeholder={t("from")}
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="border p-3 rounded-2xl"
              placeholder={t("to")}
            />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <input
              type="text"
              placeholder={t("searchTransaction")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border p-4 rounded-2xl"
            />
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
          {filteredMoney.map((item) => (
            <div key={item.id} className="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold">{item.title}</h3>
                {item.clientName && <p className="text-sm text-gray-500">👤 {item.clientName} {item.caseNumber && `| ⚖️ ${item.caseNumber}`}</p>}
                <p className={item.type === "income" ? "text-green-500" : "text-red-500"}>{formatCurrency(item.amount)}</p>
                <p className="text-xs mt-1">{item.type === "income" ? "💰 إيراد" : "💸 مصروف"}</p>
                <p className="text-xs text-gray-400 mt-1">📅 {new Date(item.date).toLocaleDateString("ar-EG")}</p>
              </div>
              {role === "admin" && (
                <div className="flex gap-3 items-center">
                  <button
                    onClick={() => {
                      setEditingItem(item);
                      setTitle(item.title || "");
                      setAmount(item.amount || "");
                      setType(item.type || "income");
                      setClientId(item.clientId || "");
                      setCaseId(item.caseId || "");
                    }}
                    className="text-blue-500"
                  >
                    ✏️
                  </button>
                  <button onClick={() => deleteMoney(item.id)} className="text-red-500">🗑️</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}