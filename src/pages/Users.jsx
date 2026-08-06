import { useEffect, useState, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { collection, getDocs, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { useTranslation } from "react-i18next";
import { toast } from "react-hot-toast";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { getDefaultPermissions } from "../utils/permissions";
import i18n from "../i18n";

const ROLE_OPTIONS = [
  { value: "admin", label: "مدير" },
  { value: "lawyer", label: "محامي" },
  { value: "secretary", label: "سكرتير" }
];

const permissionOptions = [
  { key: "canViewUsers", label: "عرض المستخدمين" },
  { key: "canCreateUsers", label: "إنشاء مستخدمين" },
  { key: "canEditUsers", label: "تعديل المستخدمين" },
  { key: "canDeleteUsers", label: "حذف المستخدمين" },

  { key: "canViewClients", label: "عرض العملاء" },
  { key: "canCreateClients", label: "إنشاء العملاء" },
  { key: "canEditClients", label: "تعديل العملاء" },
  { key: "canDeleteClients", label: "حذف العملاء" },

  { key: "canViewCases", label: "عرض القضايا" },
  { key: "canCreateCases", label: "إنشاء القضايا" },
  { key: "canEditCases", label: "تعديل القضايا" },
  { key: "canDeleteCases", label: "حذف القضايا" },

  { key: "canViewSessions", label: "عرض الجلسات" },
  { key: "canViewTasks", label: "عرض المهام" },

  { key: "canViewMoney", label: "عرض النظام المالي" },
  { key: "canViewReports", label: "عرض التقارير" },

  { key: "canViewCalendar", label: "عرض التقويم" },
  { key: "canViewCaseFiles", label: "عرض الملفات" },
  { key: "canUploadFiles", label: "رفع الملفات" },
  { key: "canDeleteFiles", label: "حذف الملفات" },

  { key: "canViewSearch", label: "البحث" },
  { key: "canViewAnalytics", label: "التحليلات" },

  { key: "canViewAI", label: "المساعد الذكي" },
  { key: "canViewAIHistory", label: "سجل الذكاء الاصطناعي" },
  { key: "canViewAIAnalytics", label: "تحليلات الذكاء الاصطناعي" },

  { key: "canViewBackup", label: "النسخ الاحتياطي" },
  { key: "canViewActivityLogs", label: "سجل الأنشطة" },
  { key: "canViewAuditLogs", label: "سجل التدقيق" },

  { key: "canExportClients", label: "تصدير العملاء" },
  { key: "canExportCases", label: "تصدير القضايا" },
  { key: "canExportSessions", label: "تصدير الجلسات" },
  { key: "canExportTasks", label: "تصدير المهام" },
  { key: "canExportMoney", label: "تصدير الحسابات" },
  { key: "canExportReports", label: "تصدير التقارير" },

];
export default function Users() {
  const { t } = useTranslation();
  const { user, hasPermission, isSuperAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const getUsers = useCallback(async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "users"));
      setUsers(querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    } catch (error) { toast.error("فشل جلب البيانات"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { getUsers(); }, [getUsers]);

  const filteredUsers = useMemo(() => {
    const term = search?.trim()?.toLowerCase() || "";
    return users.filter((u) =>
      (u.name || "").toLowerCase().includes(term) || 
      (u.email || "").toLowerCase().includes(term)
    );
  }, [users, search]);

  const updateRole = async (userId, newRole) => {
    if (userId === user?.uid) return toast.error("لا يمكن تعديل حسابك الحالي");
    if (!hasPermission("canEditUsers")) return toast.error("لا تملك صلاحية التعديل");
    
    const targetUser = users.find((u) => u.id === userId);
    if (!targetUser) return toast.error("المستخدم غير موجود");
    if (targetUser.role === newRole) return;
    if (targetUser?.isSuperAdmin) return toast.error("لا يمكن تعديل صلاحيات السوبر أدمن");

    const adminsCount = users.filter((u) => u.role === "admin" || u.isSuperAdmin).length;
    if (adminsCount <= 1 && targetUser.role === "admin" && newRole !== "admin") {
      return toast.error("لا يمكن إزالة آخر مدير بالنظام");
    }

    const oldUsers = structuredClone(users);
    const newPermissions = getDefaultPermissions(newRole);

    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: newRole, permissions: newPermissions } : u)));

    try {
      await updateDoc(doc(db, "users", userId), { role: newRole, permissions: newPermissions });
       toast.success("تم تحديث الدور");
    } catch (error) {
      setUsers(oldUsers);
      toast.error("فشل تحديث الدور");
    }
  };

  const updatePermission = async (userId, key, value) => {
    if (userId === user?.uid) return toast.error("لا يمكن تعديل صلاحيات حسابك الحالي");
    if (!hasPermission("canEditUsers")) return toast.error("لا تملك صلاحية التعديل");

    const targetUser = users.find((u) => u.id === userId);
    if (!targetUser) return toast.error("المستخدم غير موجود");
    if (targetUser?.isSuperAdmin) return toast.error("لا يمكن تعديل صلاحيات السوبر أدمن");
    if (targetUser?.permissions?.[key] === value) return;

    const oldUsers = structuredClone(users);
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, permissions: { ...u.permissions, [key]: value } } : u)));

    try {
      await updateDoc(doc(db, "users", userId), { [`permissions.${key}`]: value });
      toast.success("تم تحديث الصلاحية");
    } catch (error) {
      setUsers(oldUsers);
      toast.error("فشل تحديث الصلاحية");
    }
  };

  const deleteUser = async (targetUser) => {
    if (!hasPermission("canDeleteUsers")) return toast.error("لا تملك صلاحية الحذف");
    if (targetUser.id === user?.uid) return toast.error("لا يمكن حذف حسابك الحالي");
    if (targetUser?.isSuperAdmin) return toast.error("لا يمكن حذف السوبر أدمن");
    if (!targetUser?.id) return toast.error("بيانات المستخدم غير صحيحة");
    
    const adminsCount = users.filter((u) => u.role === "admin" || u.isSuperAdmin).length;
    if (adminsCount <= 1 && (targetUser.role === "admin" || targetUser.isSuperAdmin)) {
      return toast.error("لا يمكن حذف آخر مدير بالنظام");
    }
    
    if (!window.confirm("هل تريد حذف المستخدم؟")) return;

    const oldUsers = structuredClone(users);
    setUsers((prev) => prev.filter((u) => u.id !== targetUser.id));

    try {
      await deleteDoc(doc(db, "users", targetUser.id));
      toast.success("تم حذف المستخدم");
    } catch (error) {
      setUsers(oldUsers);
      toast.error("فشل حذف المستخدم");
    }
  };

  if (loading) return <div className="p-10 text-center text-xl">{t("loading")}...</div>;
  if (!hasPermission("canViewUsers")) return <div className="p-10 text-center text-3xl font-bold">🚫 لا تملك صلاحية الوصول</div>;

  return (
    <div className="p-4 md:p-10" dir={i18n.language === "ar" ? "rtl" : "ltr"}>
      <div className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-4xl font-bold">{t("manageUsers")}</h1>
          <p className="text-gray-500 mt-1">عدد المستخدمين: {filteredUsers.length}</p>
        </div>
        {hasPermission("canCreateUsers") && <Link to="/register" className="bg-black text-white px-6 py-3 rounded-2xl">{t("addUser")}</Link>}
      </div>

      <input type="text" placeholder={t("searchUsers")} value={search} onChange={(e) => setSearch(e.target.value)} className="w-full border p-4 rounded-2xl mb-10" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filteredUsers.map((u) => (
          <div key={u.id} className="bg-white p-6 rounded-3xl shadow">
            <h2 className="text-2xl font-bold mb-2">👤 {u.name || "---"}</h2>
            <p className="text-gray-500 mb-4">📧 {u.email || "---"}</p>
            
            <select 
              value={u.role} 
              disabled={!hasPermission("canEditUsers") || u.id === user?.uid || (!isSuperAdmin && u.isSuperAdmin)} 
              onChange={(e) => updateRole(u.id, e.target.value)} 
              className="border p-2 rounded-lg mb-4 w-full"
            >
              {ROLE_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border-t pt-4">
              {permissionOptions.map((p) => (
                <label key={p.key} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 cursor-pointer" 
                    checked={!!u.permissions?.[p.key]} 
                    disabled={!hasPermission("canEditUsers") || u.id === user?.uid || (!isSuperAdmin && u.isSuperAdmin)} 
                    onChange={(e) => updatePermission(u.id, p.key, e.target.checked)} 
                  />
                  {p.label}
                </label>
              ))}
            </div>
            
            {hasPermission("canDeleteUsers") && u.id !== user?.uid && (
              <button 
                disabled={u.isSuperAdmin} 
                onClick={() => deleteUser(u)} 
                className="mt-4 w-full text-red-500 border border-red-500 py-2 rounded-xl disabled:opacity-50"
              >
                حذف المستخدم
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}