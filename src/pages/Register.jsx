import { useState } from "react";
import { createUserWithEmailAndPassword, signOut, getAuth, sendPasswordResetEmail } from "firebase/auth";
import { doc, setDoc, serverTimestamp, collection, query, where, getDocs } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { initializeApp, getApps, deleteApp } from "firebase/app";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

import { db, firebaseConfig } from "../firebase";
import { useAuth } from "../context/AuthContext"; 
import { logActivity } from "../utils/logActivity";
import { getDefaultPermissions, PERMISSION_DEFINITIONS } from "../utils/permissions";

export default function Register() {
  const navigate = useNavigate();
  const { user: currentUser, role: currentUserRole, hasPermission, canManagePermissions } = useAuth();
  const { i18n } = useTranslation();
  const isArabic = i18n.language === "ar";

  // حالات Form البيانات
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("lawyer");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // حالة الصلاحيات المخصصة للمستخدم الجديد
  const [userPermissions, setUserPermissions] = useState(() => getDefaultPermissions("lawyer"));
  const [showPermissionsSection, setShowPermissionsSection] = useState(true);

  // 👁️ حالات إظهار / إخفاء كلمات المرور
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // عند تغيير الدور، يتم تعيين الصلاحيات الافتراضية للدور تلقائياً
  const handleRoleChange = (newRole) => {
    setRole(newRole);
    setUserPermissions(getDefaultPermissions(newRole));
  };

  // التحكم بالصلاحيات
  const handlePermissionToggle = (key) => {
    setUserPermissions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSelectAllPermissions = () => {
    const all = {};
    PERMISSION_DEFINITIONS.forEach(({ key }) => {
      all[key] = true;
    });
    setUserPermissions(all);
  };

  const handleDeselectAllPermissions = () => {
    const none = {};
    PERMISSION_DEFINITIONS.forEach(({ key }) => {
      none[key] = false;
    });
    setUserPermissions(none);
  };

  const handleResetToRoleDefault = () => {
    setUserPermissions(getDefaultPermissions(role));
  };

  // 📧 دالة إرسال رابط إعادة تعيين كلمة المرور (Password Reset)
  const handleResetPassword = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      toast.error("يرجى إدخال البريد الإلكتروني أولاً لإرسال رابط تغيير كلمة المرور");
      return;
    }

    try {
      // نستخدم auth الرئيسي لإرسال بريد إعادة التعيين
      const mainAuth = getAuth();
      await sendPasswordResetEmail(mainAuth, normalizedEmail);
      toast.success(`تم إرسال رابط إعادة تعيين كلمة المرور إلى ${normalizedEmail}`);
    } catch (err) {
      console.error("Reset Password Error:", err);
      toast.error("فشل إرسال رابط إعادة تعيين كلمة المرور، تأكد من صحة البريد الإلكتروني");
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    if (loading) return;
    setError("");

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();

    // فحص الصلاحيات
    if (!currentUser || (!canManagePermissions && !hasPermission("canCreateUsers"))) {
      const errorMsg = "ليس لديك الصلاحية المطلوبة لإضافة مستخدمين جدد";
      setError(errorMsg);
      toast.error(errorMsg);
      return;
    }

    if (role === "admin" && !currentUser?.isSuperAdmin && !(currentUserRole === "admin" || hasPermission("canCreateAdmins"))) {
      const errorMsg = "لا تملك صلاحية إنشاء حساب بصلاحيات أدمن (Admin)";
      setError(errorMsg);
      toast.error(errorMsg);
      return;
    }

    if (!trimmedName || !normalizedEmail || !password.trim() || !confirmPassword.trim()) {
      const errorMsg = "يرجى إدخال جميع البيانات المطلوبة";
      setError(errorMsg);
      toast.error(errorMsg);
      return;
    }

    if (password.length < 8) {
      const errorMsg = "كلمة المرور يجب أن تكون 8 أحرف على الأقل";
      setError(errorMsg);
      toast.error(errorMsg);
      return;
    }

    if (password !== confirmPassword) {
      const errorMsg = "كلمات المرور غير متطابقة";
      setError(errorMsg);
      toast.error(errorMsg);
      return;
    }

    let createdSecondaryApp = null;

    try {
      setLoading(true);

      // فحص عدم تكرار البريد في Firestore
      const emailQuery = query(
        collection(db, "users"),
        where("email", "==", normalizedEmail)
      );
      const querySnapshot = await getDocs(emailQuery);

      if (!querySnapshot.empty) {
        const errorMsg = "البريد الإلكتروني مسجل بالفعل في قاعدة البيانات";
        setError(errorMsg);
        toast.error(errorMsg);
        setLoading(false);
        return;
      }

      // إدارة SecondaryApp
      let secondaryApp = getApps().find((app) => app.name === "SecondaryApp");
      if (!secondaryApp) {
        secondaryApp = initializeApp(firebaseConfig, "SecondaryApp");
        createdSecondaryApp = secondaryApp;
      }

      const secondaryAuth = getAuth(secondaryApp);

      const userCredential = await createUserWithEmailAndPassword(
        secondaryAuth,
        normalizedEmail,
        password
      );

      const newUser = userCredential.user;

      try {
        await setDoc(doc(db, "users", newUser.uid), {
          uid: newUser.uid,
          name: trimmedName,
          email: normalizedEmail,
          role: role,
          permissions: userPermissions,
          status: "active",

          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),

          createdBy: currentUser?.uid || "system",
          updatedBy: currentUser?.uid || "system",
        });
      } catch (firestoreErr) {
        console.error("Firestore Save Failed, Rolling back Auth user:", firestoreErr);
        try {
          await newUser.delete();
        } catch (deleteErr) {
          console.error("Failed to cleanup orphan auth user:", deleteErr);
        }
        throw firestoreErr;
      }

      await logActivity({
        action: "CREATE_USER",
        user: currentUser,
        targetId: newUser.uid,
        targetName: trimmedName,
        entityType: "user",
        details: { role, email: normalizedEmail },
      });

      await signOut(secondaryAuth);

      toast.success("✅ تم إنشاء المستخدم وتعيين الصلاحيات بنجاح");
      navigate("/users");
    } catch (err) {
      console.error("Register Error:", err);
      let errorMsg = "فشل إنشاء المستخدم، يرجى المحاولة لاحقاً";

      if (err.code === "auth/email-already-in-use") {
        errorMsg = "البريد الإلكتروني مستخدم بالفعل في نظام الحسابات";
      } else if (err.code === "auth/invalid-email") {
        errorMsg = "صيغة البريد الإلكتروني غير صحيحة";
      }

      setError(errorMsg);
      toast.error(`❌ ${errorMsg}`);
    } finally {
      if (createdSecondaryApp) {
        try {
          await deleteApp(createdSecondaryApp);
        } catch (cleanupErr) {
          console.error("Failed to delete secondary app:", cleanupErr);
        }
      }
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100 dark:bg-gray-950 p-4 transition-colors" dir={isArabic ? "rtl" : "ltr"}>
      <div className="bg-white dark:bg-gray-900 p-6 md:p-10 rounded-3xl shadow-xl w-full max-w-[750px] border border-gray-100 dark:border-gray-800">
        <h1 className="text-3xl font-bold text-center mb-6 text-gray-800 dark:text-white">
          👤 إنشاء مستخدم جديد وتحديد الصلاحيات
        </h1>

        <form onSubmit={handleRegister} className="space-y-5">
          {/* الاسم الكامل */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">الاسم الكامل</label>
            <input
              type="text"
              placeholder="أدخل الاسم الكامل"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="border border-gray-300 dark:border-gray-700 bg-transparent p-3.5 rounded-2xl w-full dark:text-white focus:ring-2 focus:ring-black dark:focus:ring-white outline-none transition"
              required
            />
          </div>

          {/* البريد الإلكتروني */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">البريد الإلكتروني</label>
            <input
              type="email"
              placeholder="example@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="border border-gray-300 dark:border-gray-700 bg-transparent p-3.5 rounded-2xl w-full dark:text-white focus:ring-2 focus:ring-black dark:focus:ring-white outline-none transition"
              required
            />
          </div>

          {/* كلمة المرور مع أيقونة الرؤية */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">كلمة المرور</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="border border-gray-300 dark:border-gray-700 bg-transparent p-3.5 pl-12 rounded-2xl w-full dark:text-white focus:ring-2 focus:ring-black dark:focus:ring-white outline-none transition"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 text-sm font-medium transition cursor-pointer select-none"
              >
                {showPassword ? "🙈 إخفاء" : "👁️ إظهار"}
              </button>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">يجب أن تكون 8 أحرف على الأقل.</p>
          </div>

          {/* تأكيد كلمة المرور مع أيقونة الرؤية */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">تأكيد كلمة المرور</label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="border border-gray-300 dark:border-gray-700 bg-transparent p-3.5 pl-12 rounded-2xl w-full dark:text-white focus:ring-2 focus:ring-black dark:focus:ring-white outline-none transition"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 text-sm font-medium transition cursor-pointer select-none"
              >
                {showConfirmPassword ? "🙈 إخفاء" : "👁️ إظهار"}
              </button>
            </div>
          </div>

          {/* الدور / الصلاحية */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">الدور / الصلاحية الرئيسية</label>
            <select
              value={role}
              onChange={(e) => handleRoleChange(e.target.value)}
              className="border border-gray-300 dark:border-gray-700 p-3.5 rounded-2xl w-full focus:ring-2 focus:ring-black dark:focus:ring-white outline-none transition bg-white dark:bg-gray-800 dark:text-white"
            >
              <option value="lawyer">محامي (Lawyer)</option>
              <option value="secretary">سكرتير (Secretary)</option>
              
              {(currentUser?.isSuperAdmin || currentUserRole === "admin" || hasPermission("canCreateAdmins")) && (
                <option value="admin">مدير (Admin)</option>
              )}
            </select>
          </div>

          {/* قسم تخصيص الصلاحيات */}
          <div className="border border-gray-200 dark:border-gray-800 rounded-3xl p-5 bg-gray-50 dark:bg-gray-950/60 transition">
            <div className="flex items-center justify-between cursor-pointer" onClick={() => setShowPermissionsSection(!showPermissionsSection)}>
              <div>
                <h3 className="text-base font-bold text-gray-800 dark:text-white flex items-center gap-2">
                  <span>🔐</span> تخصيص صلاحيات الحساب
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  يمكنك تعديل الصلاحيات الممنوحة لهذا الحساب مخصصاً قبل الإنشاء
                </p>
              </div>
              <span className="text-gray-500 text-sm font-semibold">
                {showPermissionsSection ? "🔼 إخفاء" : "🔽 عرض"}
              </span>
            </div>

            {showPermissionsSection && (
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-800 space-y-4">
                <div className="flex flex-wrap gap-2 justify-end">
                  <button
                    type="button"
                    onClick={handleSelectAllPermissions}
                    className="px-3 py-1.5 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 text-xs font-bold hover:opacity-80 transition"
                  >
                    ✅ تحديد الكل
                  </button>
                  <button
                    type="button"
                    onClick={handleDeselectAllPermissions}
                    className="px-3 py-1.5 rounded-xl bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300 text-xs font-bold hover:opacity-80 transition"
                  >
                    🚫 إلغاء الكل
                  </button>
                  <button
                    type="button"
                    onClick={handleResetToRoleDefault}
                    className="px-3 py-1.5 rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 text-xs font-bold hover:opacity-80 transition"
                  >
                    🔄 افتراضي الدور
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto p-1">
                  {PERMISSION_DEFINITIONS.map(({ key, label }) => (
                    <label
                      key={key}
                      className="flex items-center justify-between p-3 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-xs font-medium text-gray-700 dark:text-gray-200 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800/80 transition"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={!!userPermissions[key]}
                        onChange={() => handlePermissionToggle(key)}
                        className="h-4.5 w-4.5 rounded border-gray-300 text-black focus:ring-black cursor-pointer"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* رسالة الخطأ */}
          {error && (
            <div className="p-3 rounded-xl bg-red-50 text-red-600 text-sm font-medium text-center border border-red-200">
              {error}
            </div>
          )}

          {/* خيار إرسال بريد تغيير كلمة المرور عند الحاجة */}
          <div className="flex justify-between items-center text-xs text-gray-500 dark:text-gray-400 px-1 pt-1">
            <span>هل تريد إرسال رابط تعيين كلمة المرور للمستخدم؟</span>
            <button
              type="button"
              onClick={handleResetPassword}
              className="text-blue-600 dark:text-blue-400 hover:underline font-semibold cursor-pointer"
            >
              🔑 إرسال الرابط
            </button>
          </div>

          {/* زر الإنشاء */}
          <button
            type="submit"
            disabled={loading}
            className="bg-black hover:bg-gray-800 dark:bg-white dark:hover:bg-gray-200 dark:text-black text-white w-full py-3.5 rounded-2xl font-bold transition disabled:opacity-50 mt-2 cursor-pointer shadow-md"
          >
            {loading ? "جاري الإنشاء والتوثيق..." : "➕ إنشاء المستخدم"}
          </button>
        </form>

        {/* زر الرجوع */}
        <button
          type="button"
          onClick={() => navigate("/users")}
          className="mt-3 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 w-full py-3.5 rounded-2xl font-medium transition cursor-pointer"
        >
          رجوع
        </button>
      </div>
    </div>
  );
}