
import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  MapPin,
  Clock,
  CheckCircle2,
  Truck,
  LogOut,
  Menu,
  X,
  Plus,
  ArrowRight,
  UserRound,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";

const display = {
  fontFamily: "'Bricolage Grotesque', 'Segoe UI', sans-serif",
};

function Dashboard() {
  const navigate = useNavigate();

  const [mobileMenu, setMobileMenu] = useState(false);
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Read logged-in user
  const getUser = () => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  };

  const user = getUser();

  const name =
    user.username ||
    user.first_name ||
    "Customer";

  const role = user.role || "customer";

  // Role-based dashboard navigation
  useEffect(() => {
    if (role === "delivery_staff") {
      navigate("/delivery-dashboard", { replace: true });
    } else if (role === "admin") {
      navigate("/admin-dashboard", { replace: true });
    }
  }, [role, navigate]);

  // Fetch customer's shipments
  const fetchShipments = useCallback(async () => {
    if (role !== "customer") return;

    setLoading(true);
    setError("");

    try {
      const response = await api.get("shipments/");

      const data = Array.isArray(response.data)
        ? response.data
        : response.data.results || [];

      setShipments(data);

    } catch (err) {
      console.error("Dashboard shipment error:", err);

      if (err.response?.status === 401) {
        setError("Your session has expired. Please log in again.");
      } else if (err.response?.status === 403) {
        setError("You do not have permission to view these shipments.");
      } else {
        setError(
          err.response?.data?.detail ||
          err.response?.data?.error ||
          "Unable to load shipments. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    fetchShipments();
  }, [fetchShipments]);

  // Logout
  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");

    navigate("/login", { replace: true });
  };

  // Format shipment status
  const formatStatus = (status) => {
    if (!status) return "Unknown";

    return status
      .replaceAll("_", " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  // Format date
  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "—";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Count statuses
  const countStatus = (status) => {
    return shipments.filter(
      (shipment) => shipment.status === status
    ).length;
  };

  const totalShipments = shipments.length;

  const pendingShipments = countStatus("created");

  const inTransitShipments =
    countStatus("picked_up") +
    countStatus("in_transit") +
    countStatus("out_for_delivery");

  const deliveredShipments = countStatus("delivered");

  // Latest five shipments
  const recentShipments = [...shipments]
    .sort(
      (a, b) =>
        new Date(b.created_at || 0) -
        new Date(a.created_at || 0)
    )
    .slice(0, 5);

  // Status styles
  const getStatusStyle = (status) => {
    switch (status) {
      case "delivered":
        return "bg-[#0F4C45]/10 text-[#0F4C45]";

      case "in_transit":
      case "picked_up":
      case "out_for_delivery":
        return "bg-[#FFB020]/25 text-[#7a4f00]";

      case "created":
        return "bg-[#0A2623]/8 text-[#5B7470]";

      case "failed":
        return "bg-red-100 text-red-700";

      default:
        return "bg-[#0A2623]/8 text-[#5B7470]";
    }
  };

  // Prevent other roles from rendering customer dashboard
  if (role !== "customer") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#EDF2EF]">
        <Loader2
          size={32}
          className="animate-spin text-[#0F4C45]"
        />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-[#EDF2EF] text-[#0A2623]"
      style={{
        fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
      }}
    >
      {/* Mobile top bar */}
      <div className="flex items-center justify-between bg-[#0A2623] px-6 py-4 text-white lg:hidden">
        <Link
          to="/"
          className="flex items-center gap-2 text-xl font-bold"
          style={display}
        >
          <Truck size={22} className="text-[#FFB020]" />
          ShipFlow
        </Link>

        <button
          aria-label="Toggle menu"
          onClick={() => setMobileMenu(!mobileMenu)}
        >
          {mobileMenu ? <X /> : <Menu />}
        </button>
      </div>

      {/* Mobile overlay */}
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
          <Link to="/" className="flex items-center gap-3">
            <div className="rounded-lg bg-[#0F4C45] p-2.5 text-[#FFB020]">
              <Truck size={22} />
            </div>

            <span
              className="text-2xl font-bold tracking-tight"
              style={display}
            >
              ShipFlow
            </span>
          </Link>

          <p className="mt-12 text-xs font-bold uppercase tracking-wider text-white/40">
            Menu
          </p>

          <nav className="mt-4 space-y-1.5">

            <Link
              to="/dashboard"
              onClick={() => setMobileMenu(false)}
              className="flex items-center gap-3 rounded-xl bg-[#FFB020] px-4 py-3 font-semibold text-[#0A2623]"
            >
              <LayoutDashboard size={20} />
              Dashboard
            </Link>

            <Link
              to="/my-shipments"
              onClick={() => setMobileMenu(false)}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-white/70 hover:bg-white/10 hover:text-white"
            >
              <Package size={20} />
              My shipments
            </Link>

            <Link
              to="/track"
              onClick={() => setMobileMenu(false)}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-white/70 hover:bg-white/10 hover:text-white"
            >
              <MapPin size={20} />
              Track shipment
            </Link>

          </nav>

          {/* User and logout */}
          <div className="mt-auto">

            <div className="mb-4 flex items-center gap-3 rounded-xl bg-white/10 p-4">
              <div className="rounded-full bg-[#FFB020] p-2.5 text-[#0A2623]">
                <UserRound size={18} />
              </div>

              <div className="min-w-0">
                <p className="truncate font-semibold">
                  {name}
                </p>

                <p className="text-xs text-white/55">
                  Customer Account
                </p>
              </div>
            </div>

            <button
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-white/70 hover:bg-white/10 hover:text-white"
            >
              <LogOut size={20} />
              Log out
            </button>

          </div>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1 p-6 lg:ml-72 lg:p-10">

          {/* Header */}
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">

            <div>
              <h2
                className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl"
                style={display}
              >
                Welcome back, {name}.
              </h2>

              <p className="mt-3 text-[#5B7470]">
                Manage and track your shipments in one place.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">

              <button
                type="button"
                onClick={fetchShipments}
                disabled={loading}
                className="flex items-center justify-center gap-2 rounded-xl border border-[#0A2623]/15 bg-white px-5 py-4 font-semibold hover:bg-[#EDF2EF] disabled:opacity-60"
              >
                <RefreshCw
                  size={18}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <Link
                to="/create-shipment"
                className="flex items-center justify-center gap-2 rounded-xl bg-[#FFB020] px-6 py-4 font-bold text-[#0A2623] hover:bg-[#ffc14d]"
              >
                <Plus size={20} />
                Create shipment
              </Link>

            </div>
          </div>

          {/* Statistics */}
          <div className="mt-10 grid grid-cols-2 divide-[#0A2623]/10 overflow-hidden rounded-2xl bg-white shadow-[0_8px_30px_rgba(10,38,35,0.06)] lg:grid-cols-4 lg:divide-x">

            <Stat
              title="Total shipments"
              value={loading ? "—" : totalShipments}
              icon={<Package size={20} />}
            />

            <Stat
              title="Pending"
              value={loading ? "—" : pendingShipments}
              icon={<Clock size={20} />}
            />

            <Stat
              title="In transit"
              value={loading ? "—" : inTransitShipments}
              icon={<Truck size={20} />}
              highlight
            />

            <Stat
              title="Delivered"
              value={loading ? "—" : deliveredShipments}
              icon={<CheckCircle2 size={20} />}
            />

          </div>

          {/* Recent shipments */}
          <div className="mt-8 overflow-hidden rounded-2xl bg-white shadow-[0_8px_30px_rgba(10,38,35,0.06)]">

            <div className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">

              <div>
                <h3
                  className="text-2xl font-extrabold tracking-tight"
                  style={display}
                >
                  Recent shipments
                </h3>

                <p className="mt-1 text-sm text-[#5B7470]">
                  Your latest shipments at a glance
                </p>
              </div>

              <Link
                to="/my-shipments"
                className="flex items-center gap-2 font-semibold text-[#0F4C45] hover:underline"
              >
                View all
                <ArrowRight size={18} />
              </Link>

            </div>

            {/* Loading */}
            {loading && (
              <div className="flex flex-col items-center justify-center gap-3 py-16 text-[#5B7470]">
                <Loader2
                  size={32}
                  className="animate-spin text-[#0F4C45]"
                />
                <p className="text-sm font-medium">
                  Loading your shipments...
                </p>
              </div>
            )}

            {/* Error */}
            {!loading && error && (
              <div className="mx-6 mb-6 rounded-xl border border-red-200 bg-red-50 p-5">

                <div className="flex items-center gap-3 text-red-700">
                  <AlertCircle size={22} />

                  <p className="font-semibold">
                    {error}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={fetchShipments}
                  className="mt-4 flex items-center gap-2 text-sm font-bold text-red-700 hover:underline"
                >
                  <RefreshCw size={16} />
                  Try again
                </button>

                {error.includes("log in again") && (
                  <button
                    type="button"
                    onClick={logout}
                    className="mt-3 block text-sm font-bold text-red-700 underline"
                  >
                    Go to login
                  </button>
                )}

              </div>
            )}

            {/* Empty state */}
            {!loading && !error && shipments.length === 0 && (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">

                <div className="rounded-full bg-[#EDF2EF] p-5 text-[#0F4C45]">
                  <Package size={36} />
                </div>

                <h4
                  className="mt-5 text-xl font-bold"
                  style={display}
                >
                  No shipments yet
                </h4>

                <p className="mt-2 max-w-sm text-sm text-[#5B7470]">
                  You haven't created any shipments. Create your first
                  shipment to start tracking deliveries.
                </p>

                <Link
                  to="/create-shipment"
                  className="mt-6 flex items-center gap-2 rounded-xl bg-[#FFB020] px-6 py-3 font-bold text-[#0A2623] hover:bg-[#ffc14d]"
                >
                  <Plus size={18} />
                  Create shipment
                </Link>

              </div>
            )}

            {/* Shipment table */}
            {!loading && !error && shipments.length > 0 && (
              <div className="overflow-x-auto">

                <table className="w-full min-w-[650px] text-left">

                  <thead className="bg-[#EDF2EF] text-sm text-[#5B7470]">
                    <tr>
                      <th className="px-6 py-4 font-semibold">
                        Tracking ID
                      </th>

                      <th className="px-6 py-4 font-semibold">
                        Route
                      </th>

                      <th className="px-6 py-4 font-semibold">
                        Date
                      </th>

                      <th className="px-6 py-4 font-semibold">
                        Status
                      </th>

                      <th className="px-6 py-4 font-semibold">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {recentShipments.map((shipment) => (
                      <tr
                        key={shipment.id}
                        className="border-t border-[#0A2623]/8 hover:bg-[#EDF2EF]/50"
                      >

                        <td className="px-6 py-5 font-semibold">
                          <span className="block max-w-[180px] truncate">
                            {shipment.tracking_number}
                          </span>
                        </td>

                        <td className="px-6 py-5 text-[#0A2623]/80">
                          {shipment.origin}

                          <span className="mx-2 text-[#5B7470]">
                            →
                          </span>

                          {shipment.destination}
                        </td>

                        <td className="px-6 py-5 text-[#5B7470]">
                          {formatDate(shipment.created_at)}
                        </td>

                        <td className="px-6 py-5">
                          <span
                            className={`rounded-full px-3 py-1.5 text-xs font-bold ${getStatusStyle(
                              shipment.status
                            )}`}
                          >
                            {formatStatus(shipment.status)}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <Link
                            to={`/track?tracking_number=${encodeURIComponent(
                              shipment.tracking_number
                            )}`}
                            className="font-semibold text-[#0F4C45] hover:underline"
                          >
                            Track
                          </Link>
                        </td>

                      </tr>
                    ))}
                  </tbody>

                </table>

              </div>
            )}

          </div>

          {/* Bottom card */}
          <div className="mt-8 rounded-2xl bg-[#0F4C45] p-8 text-white">

            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">

              <div>
                <h3
                  className="text-3xl font-extrabold tracking-tight"
                  style={display}
                >
                  Track your next shipment
                </h3>

                <p className="mt-3 text-white/75">
                  Get the latest status on any parcel with its tracking number.
                </p>
              </div>

              <Link
                to="/track"
                className="flex items-center justify-center gap-2 rounded-xl bg-[#FFB020] px-6 py-4 font-bold text-[#0A2623] hover:bg-[#ffc14d]"
              >
                Track shipment
                <ArrowRight size={20} />
              </Link>

            </div>
          </div>

        </main>
      </div>
    </div>
  );
}

// Dashboard statistic component
function Stat({ title, value, icon, highlight }) {
  return (
    <div className="border-b border-[#0A2623]/10 p-6 lg:border-b-0">

      <div className="flex items-center justify-between text-[#5B7470]">
        <p className="text-sm font-medium">
          {title}
        </p>

        <span
          className={
            highlight
              ? "text-[#FFB020]"
              : "text-[#0F4C45]"
          }
        >
          {icon}
        </span>
      </div>

      <p
        className="mt-4 text-5xl font-extrabold tracking-tight"
        style={display}
      >
        {value}
      </p>

    </div>
  );
}

export default Dashboard;
