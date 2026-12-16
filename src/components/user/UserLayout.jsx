import React, { useEffect, useMemo, useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../sidebar/Sidebar.jsx";
import { getUserMenuItems } from "../../utils/user/getUserMenuItem.jsx";
import i18n from "../../configuration/i18n.js";
import NavBar from "../NavBar.jsx";
import SubscriptionBanner from "./SubscriptionBanner.jsx";
import OfflineBanner from "../pwa/OfflineBanner.jsx";
import InstallBanner from "../pwa/InstallBanner.jsx";
import OutboxPanel from "../pwa/OutboxPanel.jsx";
import styles from "../../styles/layout/layout.module.scss";
import { useLanguageSync } from "../../hooks/useLanguageSync.js";
import { useThemeSync } from "../../hooks/useThemeSync.js";
import { useCurrencies } from "../../hooks/useCurrencies.js";
import { useAmountDisplay, useProjectsEnabled } from "../../hooks/usePreferences.js";
import { configureAmounts } from "../../utils/currencies/amountFormat.js";
import { useMyWork } from "../../hooks/useMyWork.js";

const UserLayout = () => {
  // the menu follows the language and the projects switch of the settings
  const [language, setLanguage] = useState(i18n.language);
   const projectsEnabled = useProjectsEnabled();
  // "My work" appears once the user is a worker in someone's project
  const { hasWork } = useMyWork();
  const menuItems = useMemo(
    () => getUserMenuItems({ projects: projectsEnabled, work: hasWork }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the labels are read again when the language changes
    [language, projectsEnabled, hasWork],
  );
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  useLanguageSync();
  useThemeSync();
  // loads the currency list early, so the forms have it when they open
  const { allCodes } = useCurrencies();
  // every amount of the pages below follows the user's choice (code or symbol)
  configureAmounts(useAmountDisplay(), allCodes);
  const [profile, setProfile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("profiles")) || null;
    } catch {
      return null;
    }
  });

  

  useEffect(() => {
    const handleLanguageChange = (code) => setLanguage(code);
    const handleProfileChange = () => {
      try {
        setProfile(JSON.parse(localStorage.getItem("profiles")) || null);
      } catch {
        setProfile(null);
      }
    };

    i18n.on("languageChanged", handleLanguageChange);
    window.addEventListener("storage", handleProfileChange);
    return () => {
      i18n.off("languageChanged", handleLanguageChange);
      window.removeEventListener("storage", handleProfileChange);
    };
  }, []);

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <Sidebar
          menuItems={menuItems}
          isMobileOpen={isMobileNavOpen}
          onMobileClose={() => setIsMobileNavOpen(false)}
        />
      </aside>
      <div className={styles.bodyLayout}>
        <div className={styles.content}>
          <header className={styles.topContent}>
            <NavBar
              profiles={profile}
              onMenuButtonClick={() => setIsMobileNavOpen(true)}
            />
          </header>
          <main className={styles.mainContent}>
            <OfflineBanner />
            <OutboxPanel />
            <SubscriptionBanner />
            <InstallBanner />
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};

export default UserLayout;