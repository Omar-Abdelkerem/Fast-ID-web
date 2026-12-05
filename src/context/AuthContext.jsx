// AuthContext.jsx: keeps the logged-in user for the whole app and reacts to session errors.
// Used by main.jsx (AuthProvider) and by pages/layouts through useAuth().
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { setGlobalErrorHandler } from "../api/client";
import { getMe, loginUser, logoutUser, registerUser } from "../api/auth";
import { useLanguage } from "./LanguageContext";
import { useToast } from "./ToastContext";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const toast = useToast();
  const currentLocation = useRef(location);
  currentLocation.current = location;
  const translateRef = useRef(t);
  translateRef.current = t;

  async function loadCurrentUser() {
    try {
      const result = await getMe({ skipGlobalErrors: true });
      setUser(result.data);
      return result.data;
    } catch (error) {
      if (error.code === "ACCOUNT_DISABLED") signOutDisabledAccount();
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }

  function signOutDisabledAccount() {
    setUser(null);
    toast.error(translateRef.current("errors.ACCOUNT_DISABLED"));
    // Logout is public and always clears the cookie; a failure here changes nothing for the user.
    logoutUser().catch(() => {});
  }

  function handleGlobalError(error) {
    const path = currentLocation.current.pathname;
    if (error.code === "UNAUTHENTICATED") {
      setUser(null);
      if (path !== "/login") {
        const from = path + currentLocation.current.search;
        navigate("/login?from=" + encodeURIComponent(from), { replace: true });
      }
      return;
    }
    if (error.code === "PASSWORD_CHANGE_REQUIRED") {
      if (path !== "/change-password") navigate("/change-password", { replace: true });
      return;
    }
    if (error.code === "ACCOUNT_DISABLED") {
      signOutDisabledAccount();
      if (path !== "/login") navigate("/login", { replace: true });
      return;
    }
    if (error.code === "RATE_LIMITED") {
      const text = error.retryAfter > 0
        ? translateRef.current("errors.RATE_LIMITED_WITH_WAIT").replace("{seconds}", String(error.retryAfter))
        : translateRef.current("errors.RATE_LIMITED");
      toast.error(text);
    }
  }

  useEffect(() => {
    setGlobalErrorHandler(handleGlobalError);
    loadCurrentUser();
    return () => setGlobalErrorHandler(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function login(identifier, password) {
    const result = await loginUser(identifier, password);
    setUser(result.data);
    return result.data;
  }

  async function register(body) {
    const result = await registerUser(body);
    setUser(result.data);
    return result.data;
  }

  async function logout() {
    try {
      await logoutUser();
    } finally {
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, refreshUser: loadCurrentUser }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
