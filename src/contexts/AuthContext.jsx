import { createContext, useState, useEffect } from "react";
import { useContext } from "react";

import { useQueryClient } from "@tanstack/react-query";
import { forgetUser, rememberUser, userWhenOffline } from "../utils/pwa/offlineAuth";
import { cacheOwner, clearOfflineCache, isOtherUser } from "../utils/pwa/offlineCache";
import { itemsOf, keepOnlyUser, loadOutbox, removeUser } from "../utils/pwa/outbox";
import { deleteMyAccount, getUser } from "../api/userService";
import { disablePushQuietly, forgetPushHere } from "../utils/pwa/push";
import { markAccountDeleted } from "../utils/user/deleteAccount";
import i18n from "../configuration/i18n";
import api, { refreshAccessToken } from "../api/axios";
import { clearAccessToken, getAccessToken, setAccessToken, takeLegacyToken } from "../api/session";
export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  // State to hold the current authenticated user, null if not authenticated
  // lagra autenticated user data i state, null om ingen är inloggad
  const [currentUser, setCurrentUser] = useState(null);

  // State to track loading status of authentication check, holla koll på loading state medans vi kollar auth satus.
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  // A new page has no access token (it lives in memory): get one from the refresh cookie.
  // Only when someone signed in on this device before; a visitor is simply not signed in.
  // false: nothing answered (no internet), the caller keeps the last user.
  const restoreSession = async () => {
    const legacy = takeLegacyToken();
    const signedInBefore = Boolean(legacy || localStorage.getItem("authUser"));
    if (getAccessToken() || !signedInBefore) return true;
    try {
      await refreshAccessToken();
      return true;
    } catch (error) {
      if (!error.response) return false;
      // signed in with the old version: no refresh cookie yet, its token works until it expires
      if (legacy) setAccessToken(legacy);
      return true;
    }
  };

  const checkAuthStatus = async () => {
    try {
      if (!(await restoreSession())) throw new Error("Network Error");
      const response = await api.get("/auth/check", {
        withCredentials: true,
      });
      rememberUser(response.data);
      setCurrentUser(response.data);
    } catch (error) {
      // no internet (or the server is down): keep the last user, the app opens offline.
      // An answer from the server (401/403) means the token is no longer good: signed out.
      const offlineUser = userWhenOffline(error);
      if (offlineUser) {
        setCurrentUser(offlineUser);
      } else {
        setCurrentUser(null);
        clearAccessToken();
        localStorage.removeItem("token");
        forgetUser();
      }
    } finally {
      setLoading(false);
    }
  };



  // once, when the app opens
  useEffect(() => {
    checkAuthStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  // A new browser: the password was right, but the server sent a 6-digit code by email
  // first (202). The page asks for it and calls verifyDevice. Otherwise: signed in.
  const login = async (loginData) => {
    try {
      const response = await api.post("/auth/login", { ...loginData, language: i18n.language });
      if (response.status === 202 && response.data?.code === "DEVICE_APPROVAL_REQUIRED") {
        return { deviceApproval: { challengeId: response.data.challengeId, email: response.data.email } };
      }
      return await finishLogin(response);
    } catch (error) {
      console.error(
        "Error during login:",
        error.response?.data || error.message,
      );
      throw error;
    }
  };

  // the code from the email: signs in, and this browser is trusted from now on
  const verifyDevice = async (challengeId, code) => {
    const response = await api.post("/auth/verify-device", { challengeId, code });
    return finishLogin(response);
  };

  const resendDeviceCode = (challengeId) => api.post("/auth/resend-device-code", { challengeId });

  // the end of every sign-in (password, or password + device code)
  const finishLogin = async (response) => {
    // تأكد أن السيرفر يرسل التوكن في حقل jwtToken (أو الاسم الذي اخترته في AuthResponse)
    const token = response.data.jwtToken;
    if (!token || token === "Login successful") {
      console.error("The server sent a success message but no real JWT token!");
      return undefined;
    }
    // someone else used this device before: their data (in memory and saved for
    // offline) must not be shown. The same user keeps it (e.g. after the token expired).
    if (isOtherUser(cacheOwner(), response.data.username)) {
      queryClient.clear();
      await clearOfflineCache();
      // nor their rows waiting to be sent
      await keepOnlyUser(response.data.username);
    }
    // in memory only; the refresh cookie (HttpOnly) brings the next ones
    setAccessToken(token);
    localStorage.removeItem("token");
    // the user area's profile (name for the navbar). /user/** is for USER only: an admin
    // asking for it gets 403, and a 403 signs the browser out, so he never got in.
    if (response.data.roles?.includes("USER")) {
      const profiles = await getUser();
      localStorage.setItem("profiles", JSON.stringify(profiles));
    }
    rememberUser(response.data);
    setCurrentUser(response.data);
    return response.data;
  };




  const register = async (registerData) => {
    try {
      const response = await api.post("/auth/register", registerData);
      // الحساب غير مفعّل لحد ما يتأكد الإيميل، فمش بنعمل setCurrentUser هنا
      return response.data;
    } catch (error) {
      console.error("Error during register:", error.response?.data || error.message);
      throw error;
    }
  };

  // nothing of this user stays on the device
  const clearDevice = async (user) => {
    clearAccessToken();
    localStorage.removeItem("token");
    localStorage.removeItem("profiles");
    forgetUser();
    // cached accounts and transactions must not be shown to the next person,
    // on the screen or from the device
    queryClient.clear();
    await clearOfflineCache();
    if (user) await removeUser(user);
    setCurrentUser(null);
  };

  // Deletes the account on the server (throws when it was not deleted), then clears this device.
  const deleteAccount = async (password) => {
    const user = cacheOwner();
    await deleteMyAccount(password);
    markAccountDeleted();
    forgetPushHere();
    // only clears the cookies: the login itself went with the account
    api.post("/auth/logout").catch(() => { });
    await clearDevice(user);
  };

  // The server ends the refresh token and clears its cookie; the access token in memory
  // is dropped here. The local cleanup runs even when the request fails.
  const logout = async () => {
    // rows still waiting to be sent are lost with the logout: ask first
    const user = cacheOwner();
    const waiting = user ? itemsOf(await loadOutbox(), user).length : 0;
    if (waiting > 0 && !window.confirm(i18n.t("pwa.outbox.logoutWaiting", { count: waiting }))) return false;
    // this device stops getting this user's notifications (before the token is gone)
    await disablePushQuietly();
    try {
      await api.post("/auth/logout");
    } catch (error) {
      console.error("Error during logout:", error.response?.data || error.message);
    } finally {
      await clearDevice(user);
    }
  };

  const value = {
    currentUser,
    login,
    verifyDevice,
    resendDeviceCode,
    register,
    logout,
    deleteAccount,
    checkAuthStatus,
    loading,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
