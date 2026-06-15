// src/utils/permissions.js

export const EMPTY_PERMISSIONS = Object.freeze({
  isSuperAdmin: false,
  canViewUsers: false, canCreateUsers: false, canEditUsers: false, canDeleteUsers: false,
  canViewClients: false, canCreateClients: false, canEditClients: false, canDeleteClients: false,
  canViewCases: false, canCreateCases: false, canEditCases: false, canDeleteCases: false,
  canViewSessions: false, canViewTasks: false,
  canViewMoney: false, canViewBackup: false,
  canViewActivityLogs: false,
});

export const createEmptyPermissions = () => ({ ...EMPTY_PERMISSIONS });

export const getDefaultPermissions = (role) => {
  if (role === "admin") return { 
    ...EMPTY_PERMISSIONS, 
    canViewUsers: true, canCreateUsers: true, canEditUsers: true, 
    canViewClients: true, canCreateClients: true, canEditClients: true, 
    canViewCases: true, canCreateCases: true, canEditCases: true, 
    canViewSessions: true, canViewTasks: true, canViewMoney: true, 
    canViewBackup: true, canViewActivityLogs: true 
  };
  if (role === "lawyer") return { 
    ...EMPTY_PERMISSIONS, 
    canViewClients: true, canViewCases: true, canCreateCases: true, 
    canEditCases: true, canViewSessions: true, canViewTasks: true 
  };
  if (role === "secretary") return { 
    ...EMPTY_PERMISSIONS, 
    canViewClients: true, canViewCases: true, canViewSessions: true, canViewTasks: true 
  };
  return createEmptyPermissions();
};