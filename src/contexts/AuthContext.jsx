import { createContext, useState, useEffect } from "react";
import api from "../api/axios";
import { useContext } from "react";
import { getUser } from "../api/userService";
import { useQueryClient } from "@tanstack/react-query";
import { forgetUser, rememberUser, userWhenOffline } from "../utils/pwa/offlineAuth";
import { cacheOwner, clearOfflineCache, isOtherUser } from "../utils/pwa/offlineCache";
import { itemsOf, keepOnlyUser, loadOutbox, removeUser } from "../utils/pwa/outbox";
import { disablePushQuietly } from "../utils/pwa/push";
import i18n from "../configuration/i18n";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  // State to hold the current authenticated user, null if not authenticated
  // lagra autenticated user data i state, null om ingen är inloggad
  const [currentUser, setCurrentUser] = useState(null);

  // State to track loading status of authentication check, holla koll på loading state medans vi kollar auth satus.
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  const checkAuthStatus = async () => {
    try {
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
        localStorage.removeItem("token");
        forgetUser();
      }
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const login = async (loginData) => {
    try {
      const response = await api.post("/auth/login", loginData);

      // تأكد أن السيرفر يرسل التوكن في حقل jwtToken (أو الاسم الذي اخترته في AuthResponse)
      const token = response.data.jwtToken;

      if (token && token !== "Login successful") {
        // someone else used this device before: their data (in memory and saved for
        // offline) must not be shown. The same user keeps it (e.g. after the token expired).
        if (isOtherUser(cacheOwner(), response.data.username)) {
          queryClient.clear();
          await clearOfflineCache();
          // nor their rows waiting to be sent
          await keepOnlyUser(response.data.username);
        }
        localStorage.setItem("token", token); // تخزين التوكن الحقيقي
        const profiles = await getUser();
        localStorage.setItem("profiles", JSON.stringify(profiles));
        rememberUser(response.data);
        setCurrentUser(response.data);
        return response.data;
      } else {
        console.error(
          "The server sent a success message but no real JWT token!",
        );
      }
    } catch (error) {
      console.error(
        "Error during login:",
        error.response?.data || error.message,
      );
      throw error;
    }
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

  // The server clears its cookie, but the token is also kept in localStorage and
  // sent as a Bearer header: without removing it here, reloading the page signed
  // the user straight back in. The local cleanup runs even when the request fails.
  // The language choice is kept on purpose.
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
      localStorage.removeItem("token");
      localStorage.removeItem("profiles");
      forgetUser();
      // cached accounts and transactions must not be shown to the next person,
      // on the screen or from the device
      queryClient.clear();
      await clearOfflineCache();
      if (user) await removeUser(user);
      setCurrentUser(null);
    }
  };

  const value = {
    currentUser,
    login,
    register,
    logout,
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
