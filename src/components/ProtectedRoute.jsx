import { Navigate } from "react-router-dom";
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
  } = useAuth();

  // 1. حالة التحميل
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        جاري التحقق من الصلاحيات...
      </div>
    );
  }

  // 2. التحقق من تسجيل الدخول
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // 3. السوبر أدمن يتجاوز جميع القيود (Security Bypass)
  if (isSuperAdmin) {
    return children;
  }

  // 4. فحص الصلاحية المطلوبة (باستخدام الدالة المساعدة)
  if (permission && !hasPermission(permission)) {
    return (
      <div className="flex h-screen items-center justify-center text-red-500 font-bold text-xl">
        🚫 غير مصرح لك بالوصول لهذه الصفحة
      </div>
    );
  }

  // 5. فحص الأدوار (إذا كان هناك قيود أدوار محددة)
  if (roles.length > 0 && !roles.includes(role)) {
    return (
      <div className="flex h-screen items-center justify-center text-red-500 font-bold text-xl">
        🚫 غير مصرح لك بالدخول لهذه القسم
      </div>
    );
  }

  // كل شيء سليم، يتم عرض المحتوى
  return children;
}