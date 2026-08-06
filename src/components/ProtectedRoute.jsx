import { Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({
  children,
  roles = [],
  permission = "",
}) {
  const {
    user,
    role,
    loading,
    hasPermission,
    isSuperAdmin,
    canManagePermissions,
  } = useAuth();
  const { t } = useTranslation();

  // 1. حالة التحميل
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        {t("auth.loadingPermissions", "Checking permissions...")}
      </div>
    );
  }

  // 2. التحقق من تسجيل الدخول
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // 3. السوبر أدمن أو المدير/المحامي الأساسي يتجاوزان القيود الأساسية
  if (isSuperAdmin || canManagePermissions) {
    return children;
  }

  // 4. فحص الصلاحية المطلوبة (باستخدام الدالة المساعدة)
  if (permission && !hasPermission(permission)) {
    return (
      <div className="flex h-screen items-center justify-center text-red-500 font-bold text-xl">
        {t("auth.accessDenied", "🚫 You are not authorized to access this page")}
      </div>
    );
  }

  // 5. فحص الأدوار (إذا كان هناك قيود أدوار محددة)
  if (roles.length > 0 && !roles.includes(role)) {
    return (
      <div className="flex h-screen items-center justify-center text-red-500 font-bold text-xl">
        {t("auth.accessDeniedRole", "🚫 You are not authorized to access this section")}
      </div>
    );
  }

  // كل شيء سليم، يتم عرض المحتوى
  return children;
}