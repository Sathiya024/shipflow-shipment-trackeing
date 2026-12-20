
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  MapPin,
  Plus,
  LogOut,
  Menu,
  X,
  UserRound,
  Settings,
} from "lucide-react";
import { display } from "../styles";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/my-shipments", label: "My shipments", icon: Package },
  { to: "/create-shipment", label: "Create shipment", icon: Plus },
  { to: "/track", label: "Track shipment", icon: MapPin },
  { to: "/profile", label: "Profile", icon: Settings },
];

function DashboardLayout({ children }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileMenu, setMobileMenu] = useState(false);

  let user = {};

  try {
    user = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    user = {};
  }

  const name = user.username || "Customer";

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div
      className="min-h-screen bg-[#EDF2EF] text-[#0A2623]"
      style={{ fontFamily: "'DM Sans', 'Segoe UI', sans-serif" }}
    >
      {/* Mobile Top Bar */}
      <div className="flex items-center justify-between bg-[#0A2623] px-6 py-4 text-white lg:hidden">
        <Link to="/" className="flex items-center">
          <img
            src="/shipflow-logo.png"
            alt="ShipFlow"
            className="h-10 w-auto max-w-[180px] object-contain"
          />
        </Link>

        <button
          aria-label="Toggle menu"
          onClick={() => setMobileMenu(!mobileMenu)}
          className="rounded-lg p-2 hover:bg-white/10"
        >
          {mobileMenu ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenu && (
        <div
          className="fixed inset-0 z-10 bg-[#0A2623]/50 lg:hidden"
          onClick={() => setMobileMenu(false)}
        />
      )}

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={`${
            mobileMenu ? "flex" : "hidden"
          } fixed inset-y-0 left-0 z-20 w-72 flex-col bg-[#0A2623] p-6 text-white lg:flex`}
        >
          {/* Brand Logo */}
          <Link
            to="/"
            onClick={() => setMobileMenu(false)}
            className="flex items-center"
          >
            <img
              src="/shipflow-logo.png"
              alt="ShipFlow"
              className="h-12 w-auto max-w-[210px] object-contain"
            />
          </Link>

          {/* Navigation Heading */}
          <p className="mt-12 text-xs font-bold uppercase tracking-wider text-white/40">
            Menu
          </p>

          {/* Navigation Links */}
          <nav className="mt-4 space-y-1.5">
            {links.map(({ to, label, icon: Icon }) => {
              const active = pathname === to;

              return (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileMenu(false)}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 ${
                    active
                      ? "bg-[#FFB020] font-semibold text-[#0A2623]"
                      : "text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon size={20} />
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* User and Logout */}
          <div className="mt-auto">
            <Link
              to="/profile"
              onClick={() => setMobileMenu(false)}
              className="mb-4 flex items-center gap-3 rounded-xl bg-white/10 p-4 hover:bg-white/15"
            >
              <div className="rounded-full bg-[#FFB020] p-2.5 text-[#0A2623]">
                <UserRound size={18} />
              </div>

              <div className="min-w-0">
                <p className="truncate font-semibold">{name}</p>
                <p className="text-xs text-white/55">
                  Customer account
                </p>
              </div>
            </Link>

            <button
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-white/70 hover:bg-white/10 hover:text-white"
            >
              <LogOut size={20} />
              Log out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 p-6 lg:ml-72 lg:p-10">
          {children}
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
