import { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
// الاستيراد الموحد من ملف الصلاحيات المركزي
import { EMPTY_PERMISSIONS, getDefaultPermissions, createEmptyPermissions, canManageUserPermissions } from "../utils/permissions";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [role, setRole] = useState("");
  const [permissions, setPermissions] = useState(() => createEmptyPermissions());
  const [loading, setLoading] = useState(true);

  const clearAuthState = useCallback(() => {
    setUser(null);
    setUserProfile(null);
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
  const canManagePermissions = useMemo(() => canManageUserPermissions({ ...userProfile, role, isSuperAdmin }, permissions), [userProfile, role, permissions, isSuperAdmin]);

  useEffect(() => {
    let isMounted = true;
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setLoading(true);

      if (!currentUser) {
        clearAuthState();
        if (isMounted) setLoading(false);
        return;
      }

      setUser(currentUser);

      if (!sessionStorage.getItem("sessionId")) {
        sessionStorage.setItem("sessionId", crypto.randomUUID());
        sessionStorage.setItem("sessionStartTime", new Date().toISOString());
      }

      try {
        const profilePromise = getDoc(doc(db, "users", currentUser.uid));
        const timeoutPromise = new Promise((resolve) => {
          setTimeout(() => resolve({ timedOut: true }), 6000);
        });

        const snap = await Promise.race([profilePromise, timeoutPromise]);
        if (!isMounted) return;

        if (snap?.timedOut) {
          console.warn("Auth profile load timed out; using default state");
          setUserProfile(null);
          setRole("");
          setPermissions(createEmptyPermissions());
        } else if (snap.exists()) {
          const data = snap.data();
          const rolePermissions = getDefaultPermissions(data.role) || createEmptyPermissions();
          const mergedPermissions = {
            ...rolePermissions,
            ...(data.permissions || {}),
          };

          setUserProfile(data);
          setRole(data.role || "");
          setPermissions(mergedPermissions);
        } else {
          setUserProfile(null);
          setRole("");
          setPermissions(createEmptyPermissions());
        }
      } catch (error) {
        console.error("Auth sync error:", error);
        setUserProfile(null);
        setRole("");
        setPermissions(createEmptyPermissions());
      } finally {
        if (isMounted) setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [clearAuthState]);

  const hasPermission = useCallback((p) => !!permissions?.[p], [permissions]);
  const hasAnyPermission = useCallback((list = []) => list.some((p) => !!permissions?.[p]), [permissions]);

  const contextValue = useMemo(() => ({
    user, role, permissions, hasPermission, hasAnyPermission,
    isSuperAdmin, isAdmin, isLawyer, isSecretary, canManagePermissions,
    logout: forceLogout, loading
  }), [user, role, permissions, hasPermission, hasAnyPermission, isSuperAdmin, isAdmin, isLawyer, isSecretary, canManagePermissions, forceLogout, loading]);

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
};