import React, { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Bell, KeyRound, Menu, X } from "lucide-react";
import { usePortal } from "../../portal/portalStore.js";
import { Notifications } from "../../portal/PortalScreen.jsx";
import { MoreLinks } from "./BottomNavigation.jsx";

export default function Header() {
  const { data } = usePortal();
  const location = useLocation();
  const [panel, setPanel] = useState(null);
  const controls = useRef(null);
  const trigger = useRef(null);
  const unread = data.notifications.filter((n) => !n.readAt).length;
  const name = data.profile.name;
  const avatar = (
    <span className="student-avatar" aria-hidden>
      {name?.slice(0, 1)}
    </span>
  );

  useEffect(() => setPanel(null), [location]);
  useEffect(() => {
    if (!panel) return;
    function dismiss(event) {
      if (event.key === "Escape") {
        setPanel(null);
        trigger.current?.focus();
      } else if (!controls.current?.contains(event.target)) {
        setPanel(null);
      }
    }
    document.addEventListener("keydown", dismiss);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [panel]);

  function toggle(id) {
    return {
      "aria-expanded": panel === id,
      "aria-controls": panel === id ? id : undefined,
      onClick(event) {
        trigger.current = event.currentTarget;
        setPanel(panel === id ? null : id);
      },
    };
  }

  return (
    <header className="student-header">
      <NavLink to="/" className="flex min-h-11 min-w-0 items-center gap-2">
        <span className="lg:hidden">{avatar}</span>
        <span className="hidden lg:inline">Xin chào,</span>
        <strong className="truncate text-brand-ink">{name}</strong>
      </NavLink>
      <div ref={controls} className="flex shrink-0 items-center gap-1">
        <button
          {...toggle("notifications")}
          aria-label={`Thông báo (${unread})`}
        >
          <Bell size={21} />
          {unread > 0 && <span className="student-count">{unread}</span>}
        </button>
        {panel === "notifications" && (
          <section
            id="notifications"
            className="student-popover portal overview-notifications"
          >
            <Notifications compact />
          </section>
        )}
        <NavLink
          to="/profile"
          className="ml-3 hidden min-h-11 items-center gap-3 border-l border-line pl-5 lg:flex"
        >
          {avatar} Đổi mật khẩu
        </NavLink>
        <button
          className="lg:hidden"
          {...toggle("student-menu")}
          aria-label="Menu"
        >
          {panel === "student-menu" ? <X /> : <Menu />}
        </button>
        {panel === "student-menu" && (
          <nav id="student-menu" className="student-popover lg:hidden">
            <NavLink to="/profile">
              <KeyRound size={19} />
              Đổi mật khẩu
            </NavLink>
            <MoreLinks />
          </nav>
        )}
      </div>
    </header>
  );
}
