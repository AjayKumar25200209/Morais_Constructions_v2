import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { FiHome, FiUsers, FiBriefcase, FiLogOut } from "react-icons/fi";
import { useAuth } from "../../context/auth-context.js";

const links = [
  { to: "/", label: "Dashboard", icon: FiHome, end: true },
  { to: "/projects", label: "Projects", icon: FiBriefcase },
  { to: "/users", label: "Users", icon: FiUsers },
];

export default function Sidebar({ isOpen, onNavigate }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 flex w-54 flex-col
        bg-[#223671] text-white
        transition-transform duration-200 md:translate-x-0
        ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
    >
      {/* Company Branding */}
      <div className="flex h-18 shrink-0 items-center border-b border-white/15 px-5">
        <NavLink
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-3"
          aria-label="Morais Constructions home"
        >
          <img
            src="/companylogo.png"
            alt="MC"
            className="h-5 w-auto shrink-0 object-contain"
          />

          <span className="flex flex-col justify-center leading-none">
            <span className="text-[13px] font-semibold tracking-wide text-white">
              MORAIS
            </span>
            <span className="mt-1 text-[8px] font-semibold tracking-[0.16em] text-[#96C9ED]">
              CONSTRUCTIONS
            </span>
          </span>
        </NavLink>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-3" aria-label="Main navigation">
        <p className="mb-2 px-3 text-[10px] font-medium uppercase tracking-[0.15em] text-[#7185AD]">
          Workspace
        </p>

        <div className="space-y-1">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex h-9 items-center gap-2 rounded-md px-3 text-[12px] transition-colors ${
                  isActive
                    ? "bg-white/[0.055] font-medium text-[#ffffff]"
                    : "font-medium text-[#91A2C2] hover:bg-white/[0.045] hover:text-[#A5B4CF]"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={16}
                    strokeWidth={1.8}
                    color={isActive ? "#ffffff" : "#8498BC"}
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Logout */}
      <div className="border-t border-white/10 px-3 pb-3 pt-3">
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex h-9 w-full items-center gap-3 rounded-md px-3
          text-[12px] font-medium text-[#D98B91]
          transition-colors duration-150
          hover:bg-[#D9534F]/10 hover:text-[#F0A3A7] disabled:cursor-wait disabled:opacity-60"
        >
          <FiLogOut size={16} strokeWidth={1.8} />
          <span>{loggingOut ? "Logging out…" : "Logout"}</span>
        </button>
      </div>
    </aside>
  );
}
