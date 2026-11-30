import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import styles from "../../styles/layout/sidebar/sidebar.module.scss";
import Close from "../icons/interface/Close";
import MenuItem from "./MenuItem";
import SidebarTop from "./SidebarTop";
import DoubleChevronLeft from "../icons/chevrons/DoubleChevronLeft.jsx";
import DoubleChevronRight from "../icons/chevrons/DoubleChevronRight.jsx";
import i18n from "../../configuration/i18n.js";

export default function Sidebar({ menuItems, isMobileOpen = false, onMobileClose }) {
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(window.innerWidth >= 1024);
  const [activeItem, setActiveItem] = useState(null);

  useEffect(() => {
    const handleResize = () => setIsOpen(window.innerWidth >= 1024);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // امنع سكرول الصفحة اللي وراء الـ drawer وهو مفتوح على الموبايل
  useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [isMobileOpen]);

  const handleMenuItemClick = (index, link) => {
    setActiveItem(index);
    if (link) navigate(link);
    onMobileClose?.();
  };


  // على الموبايل الـ drawer دايماً بيبان كامل (أيقونة + نص)، بغض النظر
  // عن حالة الطي المستقلة المستخدمة على الديسكتوب (isOpen).
  const showFullContent = isOpen || isMobileOpen;

  // items marked place: "bottom" (settings, support) sit above the logout
  const renderItems = (bottom) => menuItems
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => (item.place === "bottom") === bottom)
    .map(({ item, index }) => (
      <MenuItem
        key={index}
        item={item}
        isOpen={showFullContent}
        isActive={activeItem === index}
        onClick={() => handleMenuItemClick(index, item.link)}
      />
    ));
  const bottomItems = renderItems(true);

  return (
    <>
      <div
        className={`${styles.backdrop} ${isMobileOpen ? styles.visible : ""}`}
        onClick={onMobileClose}
        aria-hidden="true"
      />
      <div
        className={`${styles.sidebarContainer} ${showFullContent ? styles.open : styles.closed} ${isMobileOpen ? styles.mobileOpen : ""}`}
      >
        <div className={styles.top}><SidebarTop isOpen={showFullContent} /></div>

        <button
          type="button"
          className={styles.btn}
          onClick={() => setIsOpen(!isOpen)}
          aria-label={i18n.t(isOpen ? "sidebar.collapseMenu" : "sidebar.expandMenu")}
        >
          {isOpen ? <DoubleChevronLeft /> : <DoubleChevronRight />}
        </button>

        <button
          type="button"
          className={styles.mobileClose}
          onClick={onMobileClose}
          aria-label={i18n.t("sidebar.closeMenu")}
        >
          <Close />
        </button>

        <div className={styles.menuContainer}>
          <ul className={styles.menu}>{renderItems(false)}</ul>
        </div>

        {bottomItems.length > 0 && <ul className={`${styles.menu} ${styles.bottomMenu}`}>{bottomItems}</ul>}
      </div>
    </>
  );
}