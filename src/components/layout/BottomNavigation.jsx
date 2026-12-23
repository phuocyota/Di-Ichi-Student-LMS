import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  BookOpen,
  CirclePlay,
  FileText,
  LayoutDashboard,
  Trophy,
  LibraryBig,
  CircleHelp,
  LogOut,
} from "lucide-react";
import { clearAccessToken } from "../../auth/authStorage.js";
import { usePortal } from "../../portal/portalStore.js";
import logo from "../../assets/logo/LOGO_Diichi.webp";

const mainLinks = [
  ["/", "Tổng quan", LayoutDashboard],
  ["/courses", "Khóa học", BookOpen],
  ["/lessons", "Học bài", CirclePlay],
  ["/homework", "Bài tập", FileText],
  ["/achievements", "Thành tích", Trophy],
];
const moreLinks = [
  ["/lesson-library", "Thư viện bài giảng", LibraryBig],
  ["/huong-dan", "Hướng dẫn", CircleHelp],
];

function links(items) {
  return items.map(([to, label, Icon]) => (
    <NavLink key={to} to={to}>
      <Icon size={20} aria-hidden />
      {label}
    </NavLink>
  ));
}

export function MoreLinks() {
  const { busy } = usePortal();
  const navigate = useNavigate();
  return (
    <>
      {links(moreLinks)}
      <button
        disabled={busy}
        onClick={() => {
          clearAccessToken();
          navigate("/login", { replace: true });
        }}
      >
        <LogOut size={19} aria-hidden /> Đăng xuất
      </button>
    </>
  );
}

export default function BottomNavigation() {
  return (
    <nav className="student-nav" aria-label="Điều hướng chính">
      <div className="student-logo">
        <img src={logo} alt="Di-Ichi" />
      </div>
      {links(mainLinks)}
      <div className="student-secondary">
        <MoreLinks />
      </div>
    </nav>
  );
}
