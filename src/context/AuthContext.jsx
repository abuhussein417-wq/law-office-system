import { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
// الاستيراد الموحد من ملف الصلاحيات المركزي
import { EMPTY_PERMISSIONS, getDefaultPermissions, createEmptyPermissions } from "../utils/permissions";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState("");
  const [permissions, setPermissions] = useState(() => createEmptyPermissions());
  const [loading, setLoading] = useState(true);

  const clearAuthState = useCallback(() => {
    setUser(null);
    setRole("");
    setPermissions(createEmptyPermissions());
  }, []);

  const forceLogout = useCallback(async () => {
    try { 
      await signOut(auth); 
    } catch (e) { 
      console.error("Logout error:", e); 
    }
    clearAuthState();
  }, [clearAuthState]);

  const isSuperAdmin = useMemo(() => permissions?.isSuperAdmin === true, [permissions]);
  const isAdmin = useMemo(() => role === "admin", [role]);
  const isLawyer = useMemo(() => role === "lawyer", [role]);
  const isSecretary = useMemo(() => role === "secretary", [role]);

  useEffect(() => {
    let isMounted = true;
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setLoading(true);
      if (currentUser) {
        // تهيئة الجلسة عند تسجيل الدخول
        if (!sessionStorage.getItem("sessionId")) {
          sessionStorage.setItem(
            "sessionId",
            crypto.randomUUID()
          );
          sessionStorage.setItem(
            "sessionStartTime",
            new Date().toISOString()
          );
        }

        try {
          const snap = await getDoc(doc(db, "users", currentUser.uid));
          if (!isMounted) return;
          
          if (snap.exists()) {
            const data = snap.data();
           const rolePermissions =
  getDefaultPermissions(data.role) ||
  createEmptyPermissions();
            // الدمج الاحترافي للصلاحيات المخصصة
            const mergedPermissions = {
              ...rolePermissions,
              ...(data.permissions || {}),
            };

            setUser(currentUser);
            setRole(data.role || "");
            setPermissions(mergedPermissions);
          } else {
            try { await forceLogout(); } catch (e) { console.error(e); }
          }
        } catch (error) {
          console.error("Auth sync error:", error);
          try { await forceLogout(); } catch (e) { console.error(e); }
        } finally {
          if (isMounted) setLoading(false);
        }
      } else {
        clearAuthState();
        if (isMounted) setLoading(false);
      }
    });
    return () => { isMounted = false; unsubscribe(); };
  }, [clearAuthState, forceLogout]);

  const hasPermission = useCallback((p) => !!permissions?.[p], [permissions]);
  const hasAnyPermission = useCallback((list = []) => list.some((p) => !!permissions?.[p]), [permissions]);

  const contextValue = useMemo(() => ({
    user, role, permissions, hasPermission, hasAnyPermission,
    isSuperAdmin, isAdmin, isLawyer, isSecretary,
    logout: forceLogout, loading
  }), [user, role, permissions, hasPermission, hasAnyPermission, isSuperAdmin, isAdmin, isLawyer, isSecretary, forceLogout, loading]);

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
};