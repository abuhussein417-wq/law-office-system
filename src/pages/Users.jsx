import { useState, useEffect, useMemo } from "react";
import { 
  collection, 
  onSnapshot, 
  doc, 
  updateDoc, 
  serverTimestamp 
} from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { logActivity } from "../utils/logActivity";
import { getDefaultPermissions, PERMISSION_DEFINITIONS } from "../utils/permissions";

export default function Users() {
  const navigate = useNavigate();
  const { user, hasPermission, canManagePermissions } = useAuth();
  const { t, i18n } = useTranslation();
  const isArabic = i18n.language === "ar";

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [actionLoading, setActionLoading] = useState(null);
  const [permissionsModalOpen, setPermissionsModalOpen] = useState(false);
  const [selectedUserForPermissions, setSelectedUserForPermissions] = useState(null);
  const [permissionDraft, setPermissionDraft] = useState({});

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "users"), (snapshot) => {
      const usersData = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      setUsers(usersData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching users:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const stats = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.status === "active" || !u.status).length;
    const disabled = users.filter((u) => u.status === "disabled").length;
    const admins = users.filter((u) => u.role === "admin" || u.isSuperAdmin).length;
    return { total, active, disabled, admins };
  }, [users]);

  const filteredUsers = useMemo(() => {
    return users.filter((userItem) => {
      const matchesSearch = 
        (userItem.name && userItem.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (userItem.email && userItem.email.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesRole = roleFilter === "all" || userItem.role === roleFilter;
      
      const userStatus = userItem.status || "active";
      const matchesStatus = statusFilter === "all" || userStatus === statusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  const handleToggleStatus = async (targetUser) => {
    if (!user) return;

    if (!canManagePermissions && !hasPermission("canDeleteUsers")) {
      toast.error(t("usersPage.noPermissionToggleStatus", "❌ You do not have permission to enable or disable users."));
      return;
    }

    if (targetUser.isSuperAdmin) {
      toast.error("لا يمكن تعديل أو تعطيل السوبر أدمن.");
      return;
    }

    if (targetUser.id === user.uid) {
      toast.error(t("usersPage.cannotChangeOwnStatus", "⚠️ You cannot change your own account status."));
      return;
    }

    if (targetUser.role === "admin" || targetUser.isSuperAdmin) {
      const activeAdmins = users.filter(u => (u.role === "admin" || u.isSuperAdmin) && (u.status === "active" || !u.status));
      const targetIsActive = targetUser.status === "active" || !targetUser.status;
      if (targetIsActive && activeAdmins.length <= 1) {
        toast.error(t("usersPage.cannotDisableLastAdmin", "⚠️ You cannot disable the last active administrator in the system."));
        return;
      }
    }

    const newStatus = (targetUser.status === "disabled") ? "active" : "disabled";
    const actionName = newStatus === "disabled" ? "DISABLE_USER" : "ENABLE_USER";

    try {
      setActionLoading(targetUser.id);
      const userRef = doc(db, "users", targetUser.id);
      
      await updateDoc(userRef, {
        status: newStatus,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid
      });

      await logActivity({
        action: actionName,
        user,
        targetId: targetUser.id,
        targetName: targetUser.name,
        entityType: "user",
      });

      toast.success(t("usersPage.statusUpdatedSuccess", `✅ The user was ${newStatus === "disabled" ? "disabled" : "enabled"} successfully.`));
    } catch (err) {
      console.error("Error updating user status:", err);
      toast.error(t("usersPage.statusUpdateError", "❌ An error occurred while updating the user's status."));
    } finally {
      setActionLoading(null);
    }
  };

  const handleRoleChange = async (targetUser, newRole) => {
    if (!user) return;

    if (!canManagePermissions && !hasPermission("canEditUsers")) {
      toast.error(t("usersPage.noPermissionEditRole", "❌ You do not have permission to edit users' roles and permissions."));
      return;
    }

    if (targetUser.isSuperAdmin) {
      toast.error("لا يمكن تعديل أو تعطيل السوبر أدمن.");
      return;
    }

    if (targetUser.id === user.uid) {
      toast.error(t("usersPage.cannotChangeOwnRole", "⚠️ You cannot change your own role."));
      return;
    }

    if ((targetUser.role === "admin" || targetUser.isSuperAdmin) && newRole !== "admin") {
      const activeAdmins = users.filter(u => (u.role === "admin" || u.isSuperAdmin) && (u.status === "active" || !u.status));
      if (activeAdmins.length <= 1) {
        toast.error(t("usersPage.cannotChangeLastAdminRole", "⚠️ You cannot change the role of the last active administrator in the system."));
        return;
      }
    }

    try {
      setActionLoading(targetUser.id);
      const userRef = doc(db, "users", targetUser.id);

      const newPermissions = getDefaultPermissions(newRole);

      await updateDoc(userRef, {
        role: newRole,
        permissions: newPermissions,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid
      });

      await logActivity({
        action: "UPDATE_ROLE",
        user,
        targetId: targetUser.id,
        targetName: targetUser.name,
        entityType: "user",
      });

      toast.success(t("usersPage.roleUpdatedSuccess", "✅ The user's role was updated successfully."));
    } catch (err) {
      console.error("Error updating role:", err);
      toast.error(t("usersPage.roleUpdateError", "❌ An error occurred while updating the user's role."));
    } finally {
      setActionLoading(null);
    }
  };

  const handleOpenPermissionsModal = (targetUser) => {
    if (!user) return;

    if (!canManagePermissions && !hasPermission("canEditUsers")) {
      toast.error("❌ ليس لديك صلاحية لتعديل الصلاحيات.");
      return;
    }

    if (targetUser.isSuperAdmin) {
      toast.error(t("usersPage.cannotModifySuperAdminPermissions", "Super Admin permissions cannot be modified."));
      return;
    }

    if (targetUser.id === user.uid) {
      toast.error(t("usersPage.cannotModifyOwnPermissions", "⚠️ You cannot modify your own permissions."));
      return;
    }

    const basePermissions = {
      ...getDefaultPermissions(targetUser.role || "lawyer"),
      ...(targetUser.permissions || {}),
    };

    setSelectedUserForPermissions(targetUser);
    setPermissionDraft(basePermissions);
    setPermissionsModalOpen(true);
  };

  const handleSavePermissions = async () => {
    if (!user || !selectedUserForPermissions) return;

    if (!canManagePermissions && !hasPermission("canEditUsers")) {
      toast.error("❌ ليس لديك صلاحية لتعديل الصلاحيات.");
      return;
    }

    try {
      setActionLoading(selectedUserForPermissions.id);
      const userRef = doc(db, "users", selectedUserForPermissions.id);

      await updateDoc(userRef, {
        permissions: permissionDraft,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid
      });

      await logActivity({
        action: "UPDATE_PERMISSION",
        user,
        targetId: selectedUserForPermissions.id,
        targetName: selectedUserForPermissions.name,
        entityType: "user",
      });

      toast.success(t("usersPage.permissionsUpdatedSuccess", "✅ The user's permissions were updated successfully."));
      setPermissionsModalOpen(false);
      setSelectedUserForPermissions(null);
    } catch (err) {
      console.error("Error updating permissions:", err);
      toast.error(t("usersPage.permissionsUpdateError", "❌ An error occurred while updating permissions."));
    } finally {
      setActionLoading(null);
    }
  };

  const handlePermissionToggle = (permissionKey) => {
    setPermissionDraft((prev) => ({
      ...prev,
      [permissionKey]: !prev[permissionKey],
    }));
  };

  const handleToggleLanguage = () => {
    const nextLang = isArabic ? "en" : "ar";
    i18n.changeLanguage(nextLang);
    localStorage.setItem("language", nextLang);
  };

  const handleNavigateRegister = () => {
    if (!canManagePermissions && !hasPermission("canCreateUsers")) {
      toast.error(t("usersPage.noPermissionCreateUser", "❌ You do not have permission to create new users."));
      return;
    }
    navigate("/register");
  };

  if (loading) {
    return <div className="p-10 text-center dark:text-white">🔄 {t("usersPage.loadingUsers", "Loading users...")}</div>;
  }

  return (
    <div className="max-w-[1700px] mx-auto px-6 py-8 lg:px-10 lg:py-10 space-y-8 bg-gray-50 dark:bg-gray-950 min-h-screen transition-colors duration-300" dir={isArabic ? "rtl" : "ltr"}>
      
      {/* Header & Create Button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-md border border-gray-100 dark:border-gray-800">
        <div>
          <h1 className="text-3xl font-extrabold dark:text-white flex items-center gap-2">
            <span>👥</span> {t("usersPage.title", "إدارة المستخدمين")}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {t("usersPage.subtitle", "إدارة حسابات طاقم العمل، الصلاحيات، وحالات الحسابات في النظام.")}
          </p>
          {canManagePermissions && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
              <span>🔐</span>
              {t("usersPage.managePermissionsBadge", "أنت تملك صلاحية إدارة الصلاحيات")}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleToggleLanguage}
            className="rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            {isArabic ? "EN" : "عربى"}
          </button>
          <button
            onClick={handleNavigateRegister}
            className="bg-black dark:bg-white dark:text-black text-white px-6 py-3.5 rounded-2xl font-bold hover:opacity-90 transition-opacity shadow-md flex items-center gap-2 cursor-pointer"
          >
            <span>➕</span> {t("usersPage.createUser", "إنشاء مستخدم جديد")}
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-md border border-gray-100 dark:border-gray-800 flex flex-col justify-between">
          <span className="text-3xl mb-2">👥</span>
          <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{t("usersPage.totalUsers", "إجمالي المستخدمين")}</p>
            <p className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">{stats.total}</p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-md border border-gray-100 dark:border-gray-800 flex flex-col justify-between">
          <span className="text-3xl mb-2">✅</span>
          <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{t("usersPage.activeUsers", "المستخدمون النشطون")}</p>
            <p className="text-3xl font-extrabold text-green-600 dark:text-green-400 mt-1">{stats.active}</p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-md border border-gray-100 dark:border-gray-800 flex flex-col justify-between">
          <span className="text-3xl mb-2">🚫</span>
          <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{t("usersPage.disabledUsers", "المستخدمون المعطلون")}</p>
            <p className="text-3xl font-extrabold text-red-600 dark:text-red-400 mt-1">{stats.disabled}</p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-md border border-gray-100 dark:border-gray-800 flex flex-col justify-between">
          <span className="text-3xl mb-2">🛡️</span>
          <div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{t("usersPage.adminCount", "عدد المسؤولين (Admins)")}</p>
            <p className="text-3xl font-extrabold text-purple-600 dark:text-purple-400 mt-1">{stats.admins}</p>
          </div>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-md border border-gray-100 dark:border-gray-800 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="w-full md:w-96">
          <input
            type="text"
            placeholder={t("usersPage.searchPlaceholder", "Search by name or email...")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="border border-gray-200 dark:border-gray-800 bg-transparent p-3.5 rounded-2xl w-full dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="border border-gray-200 dark:border-gray-800 bg-transparent p-3.5 rounded-2xl dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[140px]"
          >
            <option value="all">{t("usersPage.allRoles", "كل الأدوار")}</option>
            <option value="admin">{t("usersPage.admin", "مسؤول")}</option>
            <option value="lawyer">{t("usersPage.lawyer", "مُحامي")}</option>
            <option value="secretary">{t("usersPage.secretary", "سكرتير")}</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-gray-200 dark:border-gray-800 bg-transparent p-3.5 rounded-2xl dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[140px]"
          >
            <option value="all">{t("usersPage.allStatus", "كل الحالات")}</option>
            <option value="active">{t("usersPage.active", "نشط")}</option>
            <option value="disabled">{t("usersPage.disabled", "معطل")}</option>
          </select>
        </div>
      </div>

      {/* Users Table / List Section */}
      <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-md border border-gray-100 dark:border-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-800 text-gray-400 text-sm font-medium bg-gray-50/50 dark:bg-gray-950/50">
                <th className="p-5">{t("usersPage.user", "المستخدم")}</th>
                <th className="p-5">{t("usersPage.email", "البريد الإلكتروني")}</th>
                <th className="p-5">{t("usersPage.role", "الدور")}</th>
                <th className="p-5">{t("usersPage.status", "الحالة")}</th>
                <th className="p-5">{t("usersPage.createdAt", "تاريخ الإنشاء")}</th>
                <th className="p-5 text-center">{t("usersPage.actions", "الإجراءات")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-12 text-gray-500">
                    {t("usersPage.noResults", "لا توجد مطابقات للبحث أو الفلترة الحالية.")}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((userItem) => {
                  const isCurrent = userItem.id === user?.uid;
                  const isDisabled = userItem.status === "disabled";
                  const isActionActive = actionLoading === userItem.id;
                  const isPrimaryLawyer = userItem.isPrimaryLawyer === true || userItem.primaryLawyer === true;
                  const isAdminUser = userItem.role === "admin" || userItem.isSuperAdmin;

                  return (
                    <tr key={userItem.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                      <td className="p-5 font-semibold dark:text-white flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-base">
                          {userItem.name ? userItem.name.charAt(0).toUpperCase() : "U"}
                        </div>
                        <div>
                          <p className="flex items-center gap-1.5 flex-wrap">
                            {userItem.name || t("usersPage.noName", "No name")}
                            {userItem.isSuperAdmin && (
                              <span className="bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 text-[10px] px-2 py-0.5 rounded-full font-bold">
                                Super Admin
                              </span>
                            )}
                            {isAdminUser && !userItem.isSuperAdmin && (
                              <span className="bg-purple-100 text-purple-800 dark:bg-purple-950/50 dark:text-purple-300 text-[10px] px-2 py-0.5 rounded-full font-bold">
                                {t("usersPage.adminLabel", "مدير")}
                              </span>
                            )}
                            {isPrimaryLawyer && !userItem.isSuperAdmin && !isAdminUser && (
                              <span className="bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300 text-[10px] px-2 py-0.5 rounded-full font-bold">
                                {t("usersPage.primaryLawyerLabel", "محامي أساسي")}
                              </span>
                            )}
                          </p>
                          {isCurrent && <span className="text-xs text-blue-500 font-normal">({t("usersPage.currentAccount", "Your current account")})</span>}
                        </div>
                      </td>

                      <td className="p-5 text-gray-600 dark:text-gray-300">
                        {userItem.email}
                      </td>

                      <td className="p-5">
                        <select
                          value={userItem.role || "lawyer"}
                          disabled={isCurrent || isActionActive || userItem.isSuperAdmin}
                          onChange={(e) => handleRoleChange(userItem, e.target.value)}
                          className="border border-gray-200 dark:border-gray-800 bg-transparent p-2 rounded-xl text-xs dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 cursor-pointer"
                        >
                          <option value="admin">{t("usersPage.admin", "مسؤول")}</option>
                          <option value="lawyer">{t("usersPage.lawyer", "مُحامي")}</option>
                          <option value="secretary">{t("usersPage.secretary", "سكرتير")}</option>
                        </select>
                      </td>

                      <td className="p-5">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold inline-block ${
                          isDisabled 
                            ? "bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-300" 
                            : "bg-green-100 dark:bg-green-950/40 text-green-700 dark:text-green-300"
                        }`}>
                          {isDisabled ? t("usersPage.disabled", "معطل") : t("usersPage.active", "نشط")}
                        </span>
                      </td>

                      <td className="p-5 text-gray-500 text-xs">
                        {userItem.createdAt?.toDate?.() ? userItem.createdAt.toDate().toLocaleDateString("ar-EG") : "---"}
                      </td>

                      <td className="p-5 text-center">
                        <div className="flex flex-wrap justify-center gap-2">
                          <button
                            disabled={isCurrent || isActionActive || userItem.isSuperAdmin}
                            onClick={() => handleOpenPermissionsModal(userItem)}
                            className="px-3 py-2 rounded-xl text-xs font-bold transition-all bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40 cursor-pointer shadow-sm"
                          >
                            {t("usersPage.permissions", "صلاحيات")}
                          </button>
                          <button
                            disabled={isCurrent || isActionActive || userItem.isSuperAdmin}
                            onClick={() => handleToggleStatus(userItem)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                              isDisabled
                                ? "bg-green-600 hover:bg-green-700 text-white"
                                : "bg-red-600 hover:bg-red-700 text-white"
                            } disabled:opacity-40 cursor-pointer shadow-sm`}
                          >
                            {isActionActive ? t("usersPage.loading", "جاري...") : (isDisabled ? t("usersPage.enable", "تفعيل") : t("usersPage.disable", "تعطيل"))}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {permissionsModalOpen && selectedUserForPermissions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-4xl max-h-[85vh] overflow-auto rounded-3xl bg-white p-6 shadow-2xl dark:bg-gray-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white">
                  {t("usersPage.permissionsModalTitle", "تعديل صلاحيات المستخدم")}
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {selectedUserForPermissions.name || selectedUserForPermissions.email} - {t("usersPage.permissionsModalSubtitle", "اختر الصلاحيات المطلوبة")}
                </p>
              </div>
              <button
                onClick={() => {
                  setPermissionsModalOpen(false);
                  setSelectedUserForPermissions(null);
                }}
                className="rounded-full bg-gray-100 px-3 py-1 text-sm font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                {t("usersPage.close", "إغلاق")}
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
              {PERMISSION_DEFINITIONS.map(({ key, label }) => (
                <label
                  key={key}
                  className="flex items-center justify-between rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-950/50 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={!!permissionDraft[key]}
                    onChange={() => handlePermissionToggle(key)}
                    className="h-5 w-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                </label>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                onClick={() => {
                  setPermissionsModalOpen(false);
                  setSelectedUserForPermissions(null);
                }}
                className="rounded-2xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 dark:border-gray-700 dark:text-gray-200"
              >
                {t("usersPage.cancel", "إلغاء")}
              </button>
              <button
                onClick={handleSavePermissions}
                disabled={actionLoading === selectedUserForPermissions.id}
                className="rounded-2xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {actionLoading === selectedUserForPermissions.id ? t("usersPage.saving", "جاري الحفظ...") : t("usersPage.savePermissions", "حفظ الصلاحيات")}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}