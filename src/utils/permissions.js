// src/utils/permissions.js

export const EMPTY_PERMISSIONS = Object.freeze({
  isSuperAdmin: false,

  canViewUsers: false,
  canCreateUsers: false,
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