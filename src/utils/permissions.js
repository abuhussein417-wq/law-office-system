// src/utils/permissions.js

export const EMPTY_PERMISSIONS = Object.freeze({
  isSuperAdmin: false,

  canViewUsers: false,
  canCreateUsers: false,
  canCreateAdmins: false,
  canEditUsers: false,
  canDeleteUsers: false,

  canViewClients: false,
  canCreateClients: false,
  canEditClients: false,
  canDeleteClients: false,

  canViewCases: false,
  canCreateCases: false,
  canEditCases: false,
  canDeleteCases: false,

  canViewSessions: false,
  canViewTasks: false,

  canViewMoney: false,
  canViewBackup: false,
  canViewActivityLogs: false,

  canViewReports: false,
  canViewAI: false,
  canViewAIHistory: false,
  canViewAIAnalytics: false,

  canViewAuditLogs: false,
  canViewCalendar: false,
  canViewCaseFiles: false,

  canViewAnalytics: false,
  canViewSearch: false,
  canExportClients: false,
  canExportCases: false,
canExportSessions: false,
canExportTasks: false,
canExportMoney: false,
canExportReports: false,
canDeleteFiles: false,
canUploadFiles: false,
});
export const createEmptyPermissions = () => ({ ...EMPTY_PERMISSIONS });

export const PERMISSION_DEFINITIONS = [
  { key: "canViewUsers", label: "عرض المستخدمين" },
  { key: "canCreateUsers", label: "إنشاء مستخدمين" },
  { key: "canCreateAdmins", label: "إنشاء مديرين" },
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
  { key: "canViewBackup", label: "عرض النسخ الاحتياطي" },
  { key: "canViewActivityLogs", label: "عرض سجل العمليات" },
  { key: "canViewReports", label: "عرض التقارير" },
  { key: "canViewAI", label: "عرض الذكاء الاصطناعي" },
  { key: "canViewAIHistory", label: "عرض تاريخ الذكاء الاصطناعي" },
  { key: "canViewAIAnalytics", label: "عرض تحليلات الذكاء الاصطناعي" },
  { key: "canViewAuditLogs", label: "عرض سجلات التدقيق" },
  { key: "canViewCalendar", label: "عرض التقويم" },
  { key: "canViewCaseFiles", label: "عرض ملفات القضايا" },
  { key: "canViewAnalytics", label: "عرض التحليلات" },
  { key: "canViewSearch", label: "عرض البحث" },
  { key: "canExportClients", label: "تصدير العملاء" },
  { key: "canExportCases", label: "تصدير القضايا" },
  { key: "canExportSessions", label: "تصدير الجلسات" },
  { key: "canExportTasks", label: "تصدير المهام" },
  { key: "canExportMoney", label: "تصدير المال" },
  { key: "canExportReports", label: "تصدير التقارير" },
  { key: "canDeleteFiles", label: "حذف الملفات" },
  { key: "canUploadFiles", label: "رفع الملفات" },
];

export const canManageUserPermissions = (userData = {}, permissions = EMPTY_PERMISSIONS) => {
  if (!userData) return false;

  const role = `${userData.role || ""}`.toLowerCase();
  const isSuperAdmin = userData.isSuperAdmin === true || permissions?.isSuperAdmin === true;
  const isAdmin = role === "admin" || isSuperAdmin;
  const isPrimaryLawyer = userData.isPrimaryLawyer === true || userData.primaryLawyer === true;

  return isAdmin || isPrimaryLawyer;
};

export const getDefaultPermissions = (role) => {
  if (role === "admin") {
  return Object.keys(EMPTY_PERMISSIONS).reduce(
    (acc, key) => {
      acc[key] = true;
      return acc;
    },
    {}
  );
}
  
  if (role === "lawyer")
  return {
    ...EMPTY_PERMISSIONS,

    canViewClients: true,

    canViewCases: true,
    canCreateCases: true,
    canEditCases: true,

    canViewSessions: true,
    canViewTasks: true,

    canViewCalendar: true,
    canViewCaseFiles: true,
canViewAnalytics: true,
    canViewSearch: true,

    canViewAI: true,
    canViewReports: true,
    
  };
 
  
  if (role === "secretary") return { 
    ...EMPTY_PERMISSIONS, 
    canViewClients: true, canViewCases: true, canViewSessions: true, canViewTasks: true ,
    canViewCalendar: true,
    canViewSearch: true,
canViewCaseFiles: true,
canExportClients: false,
canViewReports: true,
  };
  return createEmptyPermissions();
};