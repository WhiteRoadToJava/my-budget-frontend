import React from "react";
import { Outlet, useNavigate } from "react-router-dom";
import Sidebar from "../sidebar/Sidebar";
import Logout from "../icons/interface/Logout";
import i18n from "../../configuration/i18n";
import { useAuth } from "../../contexts/AuthContext";
import { getAdminMenuItems } from "../../utils/admin/getAdminMenuItems";

const AdminLayout = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  // the same as the user menu: leave even if the request fails
  const signOut = async () => {
    // false: the user chose to stay (rows still waiting to be sent)
    let left = true;
    try {
      left = (await logout()) !== false;
    } finally {
      if (left) navigate("/auth/login");
    }
  };

  const menuItems = [
    ...getAdminMenuItems(),
    { label: i18n.t("sidebar.logout"), icon: <Logout />, onSelect: signOut, place: "bottom" },
  ];

  return (
    <div style={{ display: "flex" }}>
      <Sidebar menuItems={menuItems} />

      <main className="content-area" style={{ flex: 1, padding: "20px" }}>
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
