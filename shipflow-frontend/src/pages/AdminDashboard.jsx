
import { useEffect, useState, useCallback, useMemo } from "react";
import {
  Truck,
  Package,
  Users,
  CheckCircle2,
  Clock,
  RefreshCw,
  LogOut,
  AlertCircle,
  UserRound,
  Search,
  X,
  UserCheck,
  XCircle,
} from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";

const STATUS_LABELS = {
  created: "Created",
  picked_up: "Picked Up",
  in_transit: "In Transit",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  failed: "Failed",
};

const STATUS_COLORS = {
  created: "bg-gray-100 text-gray-700",
  picked_up: "bg-blue-100 text-blue-700",
  in_transit: "bg-amber-100 text-amber-700",
  out_for_delivery: "bg-purple-100 text-purple-700",
  delivered: "bg-green-100 text-green-700",
  failed: "bg-red-100 text-red-700",
};

function getList(data, keys = []) {
  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.results)) return data.results;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  return [];
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function getCustomerName(customer) {
  if (!customer) return "Unknown";
  if (typeof customer === "string") return customer;

  return (
    customer.username ||
    customer.email ||
    customer.first_name ||
    "Unknown"
  );
}

function getStaffName(staff) {
  if (!staff) return "Not assigned";
  if (typeof staff === "string") return staff;

  return staff.username || staff.email || "Assigned";
}

function AdminDashboard() {
  const navigate = useNavigate();

  const [shipments, setShipments] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(null);
  const [selectedStaff, setSelectedStaff] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Check authentication and admin role
  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const user = getUser();

    if (!token || !user) {
      navigate("/login", { replace: true });
      return;
    }

    if (user.role !== "admin") {
      if (user.role === "delivery_staff") {
        navigate("/delivery-dashboard", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    }
  }, [navigate]);

  // Fetch shipments and delivery staff
  const fetchDashboardData = useCallback(async () => {
    const user = getUser();

    if (user?.role !== "admin") {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [shipmentResponse, staffResponse] = await Promise.all([
        api.get("shipments/admin/"),
        api.get("accounts/delivery-staff/"),
      ]);

      const shipmentData = getList(shipmentResponse.data, [
        "shipments",
        "data",
      ]);

      const staffData = getList(staffResponse.data, [
        "staff",
        "delivery_staff",
        "users",
      ]);

      setShipments(shipmentData);
      setStaff(staffData);

      // Use the latest server assignments as the dropdown values
      const assignments = {};

      shipmentData.forEach((shipment) => {
        const assignedId =
          shipment.assigned_to_id ??
          shipment.assigned_to?.id ??
          "";

        assignments[shipment.id] = assignedId
          ? String(assignedId)
          : "";
      });

      setSelectedStaff(assignments);
    } catch (err) {
      console.error(
        "Admin dashboard error:",
        err.response?.data || err
      );

      if (err.response?.status === 401) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        localStorage.removeItem("user");
        navigate("/login", { replace: true });
        return;
      }

      setError(
        err.response?.data?.error ||
          err.response?.data?.detail ||
          "Unable to load dashboard. Please check your API endpoints."
      );
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (getUser()?.role === "admin") {
      fetchDashboardData();
    }
  }, [fetchDashboardData]);

  // Assign delivery staff
  const handleAssign = async (shipmentId) => {
    const staffId = selectedStaff[shipmentId];

    if (!staffId) {
      setError("Please select a delivery staff member.");
      setSuccess("");
      return;
    }

    setAssigning(shipmentId);
    setError("");
    setSuccess("");

    try {
      await api.patch(`shipments/${shipmentId}/assign/`, {
        staff_id: Number(staffId),
      });

      setSuccess("Delivery staff assigned successfully.");

      await fetchDashboardData();
    } catch (err) {
      console.error(
        "Assignment error:",
        err.response?.data || err
      );

      setError(
        err.response?.data?.error ||
          err.response?.data?.detail ||
          "Unable to assign delivery staff."
      );
    } finally {
      setAssigning(null);
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  // Dashboard statistics
  const total = shipments.length;

  const delivered = shipments.filter(
    (shipment) => shipment.status === "delivered"
  ).length;

  const pending = shipments.filter(
    (shipment) =>
      ["created", "picked_up"].includes(shipment.status)
  ).length;

  const inTransit = shipments.filter(
    (shipment) =>
      ["in_transit", "out_for_delivery"].includes(
        shipment.status
      )
  ).length;

  const failed = shipments.filter(
    (shipment) => shipment.status === "failed"
  ).length;

  const assigned = shipments.filter(
    (shipment) =>
      shipment.assigned_to_id ||
      shipment.assigned_to?.id
  ).length;

  const stats = [
    {
      label: "Total Shipments",
      value: total,
      icon: Package,
      color: "text-[#0F4C45]",
      background: "bg-[#EDF2EF]",
    },
    {
      label: "Pending",
      value: pending,
      icon: Clock,
      color: "text-amber-600",
      background: "bg-amber-50",
    },
    {
      label: "In Transit",
      value: inTransit,
      icon: Truck,
      color: "text-blue-600",
      background: "bg-blue-50",
    },
    {
      label: "Delivered",
      value: delivered,
      icon: CheckCircle2,
      color: "text-green-600",
      background: "bg-green-50",
    },
    {
      label: "Failed",
      value: failed,
      icon: XCircle,
      color: "text-red-600",
      background: "bg-red-50",
    },
    {
      label: "Assigned",
      value: assigned,
      icon: UserCheck,
      color: "text-purple-600",
      background: "bg-purple-50",
    },
  ];

  // Search and filter shipments
  const filteredShipments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return shipments.filter((shipment) => {
      const matchesSearch =
        !query ||
        String(shipment.tracking_number || "")
          .toLowerCase()
          .includes(query) ||
        String(getCustomerName(shipment.customer))
          .toLowerCase()
          .includes(query) ||
        String(shipment.origin || "")
          .toLowerCase()
          .includes(query) ||
        String(shipment.destination || "")
          .toLowerCase()
          .includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        shipment.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [shipments, search, statusFilter]);

  return (
    <div className="min-h-screen bg-[#EDF2EF] text-[#0A2623]">
      {/* Header */}
      <header className="bg-[#0A2623] text-white shadow-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#FFB020] p-2 text-[#0A2623]">
              <Truck size={25} />
            </div>

            <div>
              <h1 className="text-xl font-bold">ShipFlow Admin</h1>
              <p className="text-sm text-gray-300">
                Management dashboard
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 transition hover:bg-white/20"
          >
            <LogOut size={17} />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-7 px-5 py-8">
        {/* Page heading */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">
              Admin Dashboard
            </h2>
            <p className="mt-1 text-[#5B7470]">
              Manage shipments, delivery staff and assignments.
            </p>
          </div>

          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-3 font-semibold transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="flex items-start justify-between gap-3 rounded-xl bg-red-100 p-4 text-red-700">
            <div className="flex items-start gap-2">
              <AlertCircle size={20} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>

            <button
              onClick={() => setError("")}
              aria-label="Close error"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Success message */}
        {success && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-green-100 p-4 text-green-700">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={20} />
              <p>{success}</p>
            </div>

            <button
              onClick={() => setSuccess("")}
              aria-label="Close success message"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Statistics */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stats.map(
            ({ label, value, icon: Icon, color, background }) => (
              <div
                key={label}
                className="rounded-2xl bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-[#5B7470]">
                    {label}
                  </p>

                  <div className={`rounded-xl p-3 ${background}`}>
                    <Icon size={22} className={color} />
                  </div>
                </div>

                <p className="mt-4 text-3xl font-bold">
                  {value}
                </p>
              </div>
            )
          )}
        </section>

        {/* Shipments section */}
        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold">
                All Shipments
              </h3>
              <p className="text-sm text-[#5B7470]">
                View shipments and assign delivery staff.
              </p>
            </div>

            <Package className="text-[#0F4C45]" size={26} />
          </div>

          {/* Search and filter */}
          <div className="mb-5 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tracking number, customer or route..."
                className="w-full rounded-xl border border-gray-300 py-3 pl-10 pr-4 outline-none transition focus:border-[#0F4C45] focus:ring-2 focus:ring-[#0F4C45]/10"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-[#0F4C45]"
            >
              <option value="all">All statuses</option>
              {Object.entries(STATUS_LABELS).map(
                ([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                )
              )}
            </select>
          </div>

          {loading ? (
            <div className="py-12 text-center text-gray-500">
              <RefreshCw
                size={25}
                className="mx-auto mb-3 animate-spin"
              />
              Loading shipments...
            </div>
          ) : filteredShipments.length === 0 ? (
            <div className="py-12 text-center">
              <Package
                size={35}
                className="mx-auto mb-3 text-gray-300"
              />
              <p className="font-semibold text-gray-600">
                {shipments.length === 0
                  ? "No shipments found."
                  : "No matching shipments."}
              </p>
              <p className="mt-1 text-sm text-gray-400">
                Try changing your search or status filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left">
                <thead>
                  <tr className="border-b bg-gray-50 text-sm text-gray-500">
                    <th className="p-3">Tracking Number</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Route</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Delivery Staff</th>
                    <th className="p-3">Assign Staff</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredShipments.map((shipment) => (
                    <tr
                      key={shipment.id}
                      className="border-b last:border-0 hover:bg-gray-50/70"
                    >
                      <td className="p-3">
                        <Link
                          to={`/track-shipment?tracking=${encodeURIComponent(
                            shipment.tracking_number || ""
                          )}`}
                          className="font-semibold text-[#0F4C45] hover:underline"
                        >
                          {shipment.tracking_number || "Unavailable"}
                        </Link>
                      </td>

                      <td className="p-3">
                        <p className="font-medium">
                          {getCustomerName(shipment.customer)}
                        </p>
                      </td>

                      <td className="p-3">
                        <div className="max-w-[220px]">
                          <p className="font-medium">
                            {shipment.origin}
                          </p>
                          <p className="text-sm text-gray-500">
                            to {shipment.destination}
                          </p>
                        </div>
                      </td>

                      <td className="p-3">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                            STATUS_COLORS[shipment.status] ||
                            "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {STATUS_LABELS[shipment.status] ||
                            shipment.status ||
                            "Unknown"}
                        </span>
                      </td>

                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <UserRound
                            size={16}
                            className="text-gray-400"
                          />
                          <span className="text-sm">
                            {getStaffName(shipment.assigned_to)}
                          </span>
                        </div>
                      </td>

                      <td className="p-3">
                        <div className="flex min-w-[230px] gap-2">
                          <select
                            value={selectedStaff[shipment.id] || ""}
                            onChange={(e) =>
                              setSelectedStaff((previous) => ({
                                ...previous,
                                [shipment.id]: e.target.value,
                              }))
                            }
                            className="min-w-0 flex-1 rounded-lg border border-gray-300 px-2 py-2 text-sm outline-none focus:border-[#0F4C45]"
                          >
                            <option value="">Select staff</option>

                            {staff.map((person) => (
                              <option
                                key={person.id}
                                value={person.id}
                              >
                                {person.username}
                              </option>
                            ))}
                          </select>

                          <button
                            onClick={() => handleAssign(shipment.id)}
                            disabled={
                              assigning !== null ||
                              staff.length === 0 ||
                              !selectedStaff[shipment.id]
                            }
                            className="rounded-lg bg-[#0F4C45] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#0A2623] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {assigning === shipment.id
                              ? "Assigning..."
                              : "Assign"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-4 text-sm text-gray-500">
            Showing {filteredShipments.length} of {shipments.length} shipments
          </p>
        </section>

        {/* Delivery staff */}
        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-[#EDF2EF] p-3">
                <Users className="text-[#0F4C45]" size={24} />
              </div>

              <div>
                <h3 className="text-xl font-bold">
                  Delivery Staff
                </h3>
                <p className="text-sm text-[#5B7470]">
                  {staff.length} delivery staff members
                </p>
              </div>
            </div>
          </div>

          {loading ? (
            <p className="py-5 text-center text-gray-500">
              Loading delivery staff...
            </p>
          ) : staff.length === 0 ? (
            <div className="py-8 text-center text-gray-500">
              <Users
                size={32}
                className="mx-auto mb-2 text-gray-300"
              />
              No active delivery staff found.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {staff.map((person) => (
                <div
                  key={person.id}
                  className="flex items-center gap-3 rounded-xl border border-gray-200 p-4 transition hover:border-[#0F4C45]/40 hover:bg-[#EDF2EF]/40"
                >
                  <div className="rounded-full bg-[#EDF2EF] p-3">
                    <UserRound className="text-[#0F4C45]" />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {person.username}
                    </p>
                    <p className="truncate text-sm text-gray-500">
                      {person.email}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
