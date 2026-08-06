
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { APP_VERSION } from "../config/appConfig";

const getSeverity = (action = "") => {
  if (
    action.includes("DELETE") ||
    action.includes("RESTORE")
  ) {
    return "high";
  }

 if (
  action.includes("UPDATE") ||
  action.includes("CREATE") ||
  action.includes("EXPORT") ||
  action.includes("ADD") ||
  action.includes("CHANGE") ||
  action.includes("MARK")
) {
  return "medium";
}

  if (
    action.includes("LOGIN") ||
    action.includes("LOGOUT")
  ) {
    return "medium";
  }

  return "low";
};

export const logActivity = async ({
  action,
  user = null,
  entityType = "",
  targetId = "",
  targetName = "",
  details = {},
}) => {
  if (!action) {
    console.warn(
      "logActivity called without action"
    );

    return {
      success: false,
    };
  }

  try {
    // تنظيف البيانات من undefined و null
    const cleanDetails = Object.fromEntries(
      Object.entries(details || {}).filter(
        ([_, value]) => value !== undefined && value !== null
      )
    );
     if (cleanDetails &&
Object.keys(cleanDetails).length > 50) {
  console.warn("Large details object detected");
} 
    const docRef = await addDoc(
      collection(db, "activity_logs"),
      {
        // معلومات العملية
        action: action ?? "UNKNOWN_ACTION",
        entityType: entityType ?? "UNKNOWN_ENTITY",

        // معلومات العنصر
        targetId: targetId ?? "",
        targetName: targetName ?? "",

        // معلومات المستخدم
        userId: user?.uid ?? "",
        userEmail: user?.email ?? "",
        userName:
          user?.displayName ??
          user?.email ??
          "Unknown User",
          userRole: user?.role ?? "",
        sessionId:
          typeof sessionStorage !== "undefined"
            ? sessionStorage.getItem("sessionId") || ""
            : "",

        // تفاصيل إضافية
        details: cleanDetails,

        // مستوى الخطورة
        severity: getSeverity(action),

        // إصدار التطبيق
        appVersion: APP_VERSION,

        // التوقيت
        createdAt: serverTimestamp(),
        localTimestamp: new Date().toISOString(),

        // الصفحة الحالية
        page:
          typeof window !== "undefined"
            ? window.location.pathname
            : "",

        // معلومات الجلسة
        sessionStartTime:
          typeof sessionStorage !== "undefined"
            ? sessionStorage.getItem("sessionStartTime") || ""
            : "",

        // جاهز للتطوير لاحقاً
        ip: "",
        fingerprint: "",

        // معلومات الجهاز
        device:
          typeof navigator !== "undefined"
            ? navigator.userAgent
            : "Unknown Device",

        platform:
          typeof navigator !== "undefined"
            ? navigator.platform
            : "Unknown Platform",

        language:
          typeof navigator !== "undefined"
            ? navigator.language
            : "Unknown Language",
      }
    );

    return {
      success: true,
      id: docRef.id,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    console.error("Activity Logger Error:", error);

    return {
      success: false,
      error: error.message,
    };
  }
};

export default logActivity;
