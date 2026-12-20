
import { useCallback, useEffect, useState } from "react";
import {
  Package,
  MapPin,
  Clock,
  CheckCircle2,
  RefreshCw,
  LogOut,
  AlertCircle,
  UserRound,
  Navigation,
  Search,
  ExternalLink,
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

const STATUS_OPTIONS = {
  created: ["picked_up"],
  picked_up: ["in_transit", "failed"],
  in_transit: ["out_for_delivery", "failed"],
  out_for_delivery: ["delivered", "failed"],
  delivered: [],
  failed: [],
};

const STATUS_LABELS = {
  created: "Created",
  picked_up: "Picked Up",
  in_transit: "In Transit",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  failed: "Delivery Failed",
};

const STATUS_COLORS = {
  created: "bg-gray-100 text-gray-700",
  picked_up: "bg-blue-100 text-blue-700",
  in_transit: "bg-amber-100 text-amber-700",
  out_for_delivery: "bg-purple-100 text-purple-700",
  delivered: "bg-green-100 text-green-700",
  failed: "bg-red-100 text-red-700",
};

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function getErrorMessage(err) {
  const data = err.response?.data;

  if (typeof data === "string") return data;

  if (data?.error) return data.error;
  if (data?.detail) return data.detail;

  if (data && typeof data === "object") {
    const firstError = Object.values(data).flat()[0];

    if (typeof firstError === "string") {
      return firstError;
    }
  }

  return "Something went wrong. Please try again.";
}

function DeliveryStaffDashboard() {
  const navigate = useNavigate();

  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);

  const [selectedStatus, setSelectedStatus] = useState({});
  const [locations, setLocations] = useState({});
  const [search, setSearch] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Authentication and role verification
  useEffect(() => {
    const token = localStorage.getItem("access_token");

    let user = null;

    try {
      user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      user = null;
    }

    if (!token || !user) {
      navigate("/login", { replace: true });
      return;
    }

    if (user.role !== "delivery_staff") {
      if (user.role === "admin") {
        navigate("/admin-dashboard", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    }
  }, [navigate]);

  // Fetch assigned shipments
  const fetchShipments = useCallback(async (showLoader = true) => {
    if (showLoader) {
      setLoading(true);
    }

    setError("");

    try {
      const response = await api.get("shipments/assigned/");

      const data = response.data;

      const shipmentList = Array.isArray(data)
        ? data
        : data.results || data.shipments || [];

      setShipments(shipmentList);
    } catch (err) {
      console.error(
        "Delivery dashboard error:",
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
        getErrorMessage(err) ||
          "Unable to load assigned shipments."
      );
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  }, [navigate]);

  // Load shipments after authentication
  useEffect(() => {
    let user = null;

    try {
      user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      user = null;
    }

    if (user?.role === "delivery_staff") {
      fetchShipments();
    }
  }, [fetchShipments]);

  // Update shipment status
  const updateStatus = async (shipment) => {
    const newStatus = selectedStatus[shipment.id];

    if (!newStatus) {
      setError("Please select a shipment status.");
      return;
    }

    const allowed = STATUS_OPTIONS[shipment.status] || [];

    if (!allowed.includes(newStatus)) {
      setError("This status transition is not allowed.");
      return;
    }

    const location = (locations[shipment.id] || "").trim();

    if (!location) {
      setError("Please enter the current shipment location.");
      return;
    }

    setUpdating(shipment.id);
    setError("");
    setSuccess("");

    try {
      const response = await api.post(
        `shipments/${shipment.id}/update-status/`,
        {
          status: newStatus,
          location_description: location,
        }
      );

      setSuccess(
        response.data?.message ||
          `Shipment ${shipment.tracking_number} updated to ${STATUS_LABELS[newStatus]}.`
      );

      setSelectedStatus((previous) => ({
        ...previous,
        [shipment.id]: "",
      }));

      setLocations((previous) => ({
        ...previous,
        [shipment.id]: "",
      }));

      // Refresh without showing the full-page loading state
      await fetchShipments(false);
    } catch (err) {
      console.error(
        "Status update error:",
        err.response?.data || err
      );

      if (err.response?.status === 401) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        localStorage.removeItem("user");

        navigate("/login", { replace: true });
        return;
      }

      setError(getErrorMessage(err) || "Unable to update shipment status.");
    } finally {
      setUpdating(null);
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
  const delivered = shipments.filter(
    (shipment) => shipment.status === "delivered"
  ).length;

  const active = shipments.filter(
    (shipment) =>
      !["delivered", "failed"].includes(shipment.status)
  ).length;

  const failed = shipments.filter(
    (shipment) => shipment.status === "failed"
  ).length;

  const pending = shipments.filter(
    (shipment) => shipment.status === "created"
  ).length;

  // Search shipments
  const filteredShipments = shipments.filter((shipment) => {
    const value = search.toLowerCase();

    const customerName =
      shipment.customer_name ||
      shipment.customer?.username ||
      shipment.customer?.email ||
      shipment.customer ||
      "";

    return (
      String(shipment.tracking_number || "")
        .toLowerCase()
        .includes(value) ||
      String(shipment.origin || "")
        .toLowerCase()
        .includes(value) ||
      String(shipment.destination || "")
        .toLowerCase()
        .includes(value) ||
      String(customerName)
        .toLowerCase()
        .includes(value)
    );
  });

  return (
    <div className="min-h-screen bg-[#EDF2EF] text-[#0A2623]">

      {/* Header */}
      <header className="bg-[#0A2623] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">

          <Link to="/" className="flex items-center">
            <img
              src="/shipflow-logo.png"
              alt="ShipFlow"
              className="h-12 w-auto max-w-[210px] object-contain"
            />
          </Link>

          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-white/70 sm:block">
              Delivery Staff
            </span>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 transition hover:bg-white/20"
            >
              <LogOut size={17} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-7 px-5 py-8">

        {/* Page heading */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">
              Delivery Dashboard
            </h2>

            <p className="mt-1 text-[#5B7470]">
              Manage assigned deliveries and update shipment progress.
            </p>
          </div>

          <button
            onClick={() => fetchShipments()}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-3 font-semibold transition hover:bg-gray-50 disabled:opacity-50"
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
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
          >
            <AlertCircle size={20} className="mt-0.5 shrink-0" />

            <div className="flex-1 text-sm font-medium">
              {error}
            </div>

            <button
              onClick={() => setError("")}
              aria-label="Close error"
              className="text-red-500 hover:text-red-800"
            >
              ✕
            </button>
          </div>
        )}

        {/* Success message */}
        {success && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-green-700"
          >
            <CheckCircle2 size={20} className="shrink-0" />

            <div className="flex-1 text-sm font-medium">
              {success}
            </div>

            <button
              onClick={() => setSuccess("")}
              aria-label="Close success message"
              className="text-green-700 hover:text-green-900"
            >
              ✕
            </button>
          </div>
        )}

        {/* Statistics */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <Package className="text-[#0F4C45]" size={25} />
            <p className="mt-3 text-sm text-gray-500">Total Assigned</p>
            <p className="mt-1 text-3xl font-bold">{shipments.length}</p>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <Navigation className="text-amber-600" size={25} />
            <p className="mt-3 text-sm text-gray-500">Active Deliveries</p>
            <p className="mt-1 text-3xl font-bold">{active}</p>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <Clock className="text-blue-600" size={25} />
            <p className="mt-3 text-sm text-gray-500">Pending Pickup</p>
            <p className="mt-1 text-3xl font-bold">{pending}</p>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <CheckCircle2 className="text-green-600" size={25} />
            <p className="mt-3 text-sm text-gray-500">Delivered</p>
            <p className="mt-1 text-3xl font-bold">{delivered}</p>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <AlertCircle className="text-red-600" size={25} />
            <p className="mt-3 text-sm text-gray-500">Failed</p>
            <p className="mt-1 text-3xl font-bold">{failed}</p>
          </div>

        </section>

        {/* Shipment list */}
        <section className="space-y-5">

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

            <div>
              <h3 className="text-xl font-bold">
                My Assigned Shipments
              </h3>

              <p className="text-sm text-[#5B7470]">
                Only shipments assigned to your account appear here.
              </p>
            </div>

            {/* Search */}
            <div className="relative w-full sm:max-w-sm">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tracking number or location"
                className="w-full rounded-xl border border-gray-300 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[#0F4C45]"
              />
            </div>
          </div>

          {/* Loading */}
          {loading ? (
            <div className="rounded-2xl bg-white p-12 text-center">
              <RefreshCw
                size={30}
                className="mx-auto animate-spin text-[#0F4C45]"
              />

              <p className="mt-3 text-sm text-gray-500">
                Loading assigned shipments...
              </p>
            </div>

          ) : filteredShipments.length === 0 ? (

            <div className="rounded-2xl bg-white p-12 text-center">
              <Package
                className="mx-auto mb-3 text-gray-400"
                size={38}
              />

              <p className="font-semibold">
                {search
                  ? "No matching shipments found"
                  : "No assigned shipments"}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                {search
                  ? "Try another tracking number or location."
                  : "Your administrator has not assigned any shipments yet."}
              </p>
            </div>

          ) : (

            <div className="grid gap-5 lg:grid-cols-2">

              {filteredShipments.map((shipment) => {
                const options =
                  STATUS_OPTIONS[shipment.status] || [];

                const customerName =
                  shipment.customer_name ||
                  shipment.customer?.username ||
                  shipment.customer?.email ||
                  shipment.customer ||
                  "Customer";

                return (
                  <article
                    key={shipment.id}
                    className="overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-md"
                  >
                    <div className="p-6">

                      {/* Shipment heading */}
                      <div className="flex flex-wrap items-start justify-between gap-3">

                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                            Tracking Number
                          </p>

                          <h4 className="mt-1 break-all font-bold">
                            {shipment.tracking_number}
                          </h4>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            STATUS_COLORS[shipment.status] ||
                            "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {STATUS_LABELS[shipment.status] ||
                            shipment.status}
                        </span>
                      </div>

                      {/* Shipment information */}
                      <div className="my-5 space-y-4">

                        <div className="flex items-start gap-3">
                          <MapPin
                            className="mt-1 shrink-0 text-[#0F4C45]"
                            size={19}
                          />

                          <div>
                            <p className="text-xs text-gray-500">Origin</p>
                            <p className="font-medium">
                              {shipment.origin || "Not available"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3">
                          <Navigation
                            className="mt-1 shrink-0 text-[#FFB020]"
                            size={19}
                          />

                          <div>
                            <p className="text-xs text-gray-500">Destination</p>
                            <p className="font-medium">
                              {shipment.destination || "Not available"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3">
                          <UserRound
                            className="mt-1 shrink-0 text-[#0F4C45]"
                            size={19}
                          />

                          <div>
                            <p className="text-xs text-gray-500">Customer</p>
                            <p className="font-medium">{customerName}</p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3">
                          <Clock
                            className="mt-1 shrink-0 text-[#0F4C45]"
                            size={19}
                          />

                          <div>
                            <p className="text-xs text-gray-500">Created</p>
                            <p className="font-medium">
                              {formatDate(shipment.created_at)}
                            </p>
                          </div>
                        </div>

                      </div>

                      {/* Tracking page link */}
                      <Link
                        to={`/track-shipment?tracking=${encodeURIComponent(
                          shipment.tracking_number
                        )}`}
                        className="mb-5 flex items-center justify-center gap-2 rounded-xl border border-[#DCE7E1] px-4 py-3 text-sm font-semibold text-[#0F4C45] transition hover:bg-[#EDF2EF]"
                      >
                        <ExternalLink size={17} />
                        View Tracking History
                      </Link>

                      {/* Update status */}
                      <div className="border-t pt-5">

                        {options.length === 0 ? (

                          <div
                            className={`rounded-xl p-4 text-sm ${
                              shipment.status === "delivered"
                                ? "bg-green-50 text-green-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            <div className="flex items-center gap-2 font-semibold">
                              <CheckCircle2 size={18} />

                              {shipment.status === "delivered"
                                ? "Shipment successfully delivered."
                                : "This shipment is closed. No further status updates are available."}
                            </div>
                          </div>

                        ) : (

                          <div className="space-y-3">

                            <h5 className="font-semibold">
                              Update Shipment Status
                            </h5>

                            <div>
                              <label
                                htmlFor={`status-${shipment.id}`}
                                className="mb-2 block text-sm font-medium text-gray-600"
                              >
                                New Status
                              </label>

                              <select
                                id={`status-${shipment.id}`}
                                value={selectedStatus[shipment.id] || ""}
                                onChange={(e) => {
                                  setSelectedStatus((previous) => ({
                                    ...previous,
                                    [shipment.id]: e.target.value,
                                  }));

                                  setError("");
                                }}
                                disabled={updating === shipment.id}
                                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#0F4C45] disabled:bg-gray-100"
                              >
                                <option value="">
                                  Select next status
                                </option>

                                {options.map((option) => (
                                  <option key={option} value={option}>
                                    {STATUS_LABELS[option]}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label
                                htmlFor={`location-${shipment.id}`}
                                className="mb-2 block text-sm font-medium text-gray-600"
                              >
                                Current Location
                              </label>

                              <input
                                id={`location-${shipment.id}`}
                                type="text"
                                value={locations[shipment.id] || ""}
                                onChange={(e) => {
                                  setLocations((previous) => ({
                                    ...previous,
                                    [shipment.id]: e.target.value,
                                  }));

                                  setError("");
                                }}
                                disabled={updating === shipment.id}
                                placeholder="Enter current delivery location"
                                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-[#0F4C45] disabled:bg-gray-100"
                              />
                            </div>

                            <button
                              type="button"
                              onClick={() => updateStatus(shipment)}
                              disabled={updating !== null}
                              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F4C45] px-4 py-3 font-semibold text-white transition hover:bg-[#0A2623] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {updating === shipment.id ? (
                                <>
                                  <RefreshCw
                                    size={17}
                                    className="animate-spin"
                                  />
                                  Updating Shipment...
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 size={18} />
                                  Update Shipment
                                </>
                              )}
                            </button>

                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}

            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default DeliveryStaffDashboard;
