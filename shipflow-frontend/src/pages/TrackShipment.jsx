
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Link, useSearchParams } from "react-router-dom";

import {
  Truck,
  Package,
  Search,
  MapPin,
  CalendarDays,
  Clock,
  CheckCircle2,
  CircleDot,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Copy,
  Navigation,
} from "lucide-react";

import api from "../services/api";
import DashboardLayout from "../components/DashboardLayout";
import ShipmentMap from "../components/ShipmentMap";

const display = {
  fontFamily: "'Bricolage Grotesque', 'Segoe UI', sans-serif",
};

const body = {
  fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
};

const statusLabels = {
  created: "Shipment Created",
  picked_up: "Picked Up",
  in_transit: "In Transit",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  failed: "Delivery Failed",
};

const statusOrder = [
  "created",
  "picked_up",
  "in_transit",
  "out_for_delivery",
  "delivered",
];

const statusIcons = {
  created: Package,
  picked_up: CheckCircle2,
  in_transit: Truck,
  out_for_delivery: Navigation,
  delivered: CheckCircle2,
  failed: AlertCircle,
};

const isValidUUID = (value) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

function TrackShipment() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [trackingNumber, setTrackingNumber] = useState(
    searchParams.get("tracking") ||
      searchParams.get("id") ||
      ""
  );

  const [shipment, setShipment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const lastAutoFetched = useRef("");

  const isLoggedIn = Boolean(
    localStorage.getItem("access_token")
  );

  // Fetch shipment from Django API
  const fetchShipment = useCallback(
    async (value) => {
      const trackingId = value.trim();

      if (!trackingId) {
        setError("Please enter a tracking number.");
        setShipment(null);
        return;
      }

      if (!isValidUUID(trackingId)) {
        setError("Please enter a valid tracking number.");
        setShipment(null);
        return;
      }

      lastAutoFetched.current = trackingId;

      setLoading(true);
      setError("");
      setShipment(null);
      setCopied(false);

      try {
        const response = await api.get(
          `shipments/track/${encodeURIComponent(trackingId)}/`
        );

        setShipment(response.data);
        setTrackingNumber(trackingId);

        setSearchParams({
          tracking: trackingId,
        });
      } catch (err) {
        const statusCode = err.response?.status;

        if (statusCode === 404) {
          setError(
            "No shipment found with this tracking number."
          );
        } else if (
          statusCode === 401 ||
          statusCode === 403
        ) {
          setError(
            "You do not have permission to view this shipment."
          );
        } else {
          setError(
            err.response?.data?.detail ||
              err.response?.data?.error ||
              "Unable to retrieve shipment details. Please try again."
          );
        }
      } finally {
        setLoading(false);
      }
    },
    [setSearchParams]
  );

  // Automatically track shipment from URL
  useEffect(() => {
    const initialTracking =
      searchParams.get("tracking") ||
      searchParams.get("id");

    if (
      initialTracking &&
      initialTracking !== lastAutoFetched.current
    ) {
      setTrackingNumber(initialTracking);
      fetchShipment(initialTracking);
    }
  }, [searchParams, fetchShipment]);

  // FIX: Backend returns "history"
  const trackingHistory = useMemo(() => {
    const history =
      shipment?.history ||
      shipment?.tracking_history ||
      shipment?.tracking_events ||
      [];

    return [...history].sort(
      (a, b) =>
        new Date(
          b.occurred_at || b.created_at || 0
        ) -
        new Date(
          a.occurred_at || a.created_at || 0
        )
    );
  }, [shipment]);

  // Chronological history for map
  const mapTrackingHistory = useMemo(() => {
    return [...trackingHistory].sort(
      (a, b) =>
        new Date(
          a.occurred_at || a.created_at || 0
        ) -
        new Date(
          b.occurred_at || b.created_at || 0
        )
    );
  }, [trackingHistory]);

  // Latest GPS location
  const currentLocation = useMemo(() => {
    return (
      [...mapTrackingHistory]
        .reverse()
        .find(
          (event) =>
            event.latitude !== null &&
            event.latitude !== undefined &&
            event.longitude !== null &&
            event.longitude !== undefined
        ) || null
    );
  }, [mapTrackingHistory]);

  // FIX: Backend returns current_status
  const currentStatus =
    shipment?.current_status ||
    shipment?.status ||
    "created";

  const currentStatusIndex =
    statusOrder.indexOf(currentStatus);

  const progressPercentage =
    currentStatus === "failed"
      ? 0
      : currentStatusIndex >= 0
        ? (currentStatusIndex /
            (statusOrder.length - 1)) *
          100
        : 0;

  const handleSubmit = (event) => {
    event.preventDefault();
    fetchShipment(trackingNumber);
  };

  // Copy tracking number
  const handleCopy = async () => {
    if (!shipment?.tracking_number) return;

    try {
      await navigator.clipboard.writeText(
        shipment.tracking_number
      );

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      setError("Unable to copy tracking number.");
    }
  };

  const pageContent = (
    <div
      className="min-h-screen bg-[#F5F8F6] text-[#0A2623]"
      style={body}
    >
      {/* Public navigation */}
      {!isLoggedIn && (
        <header className="border-b border-[#E1EAE5] bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
            <Link
              to="/"
              className="flex items-center gap-3"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F4C45] text-white">
                <Truck size={21} />
              </div>

              <div>
                <h1
                  className="text-xl font-extrabold tracking-tight"
                  style={display}
                >
                  ShipFlow
                </h1>

                <p className="text-xs text-[#78908A]">
                  Shipment Tracking
                </p>
              </div>
            </Link>

            <Link
              to="/login"
              className="rounded-xl bg-[#0F4C45] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0A3934]"
            >
              Login
            </Link>
          </div>
        </header>
      )}

      <main className="mx-auto max-w-7xl space-y-8 px-5 py-8 sm:px-8 lg:py-12">

        {/* Page heading */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#5B7470]">
            {isLoggedIn ? (
              <Link
                to="/dashboard"
                className="flex items-center gap-1 hover:text-[#0F4C45]"
              >
                <ArrowLeft size={16} />
                Dashboard
              </Link>
            ) : (
              <Link
                to="/"
                className="flex items-center gap-1 hover:text-[#0F4C45]"
              >
                <ArrowLeft size={16} />
                Home
              </Link>
            )}

            <span>/</span>
            <span>Track Shipment</span>
          </div>

          <div>
            <h2
              className="text-3xl font-extrabold tracking-tight sm:text-4xl"
              style={display}
            >
              Track your shipment
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#668079] sm:text-base">
              Enter your tracking number to view the latest
              shipment status, location, and delivery updates.
            </p>
          </div>
        </section>

        {/* Tracking search */}
        <section className="rounded-3xl border border-[#E1EAE5] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDF5F1] text-[#0F4C45]">
              <Search size={21} />
            </div>

            <div>
              <h3
                className="font-bold text-[#0A2623]"
                style={display}
              >
                Shipment tracking
              </h3>

              <p className="text-sm text-[#78908A]">
                Enter your shipment tracking ID below.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <div className="relative flex-1">
              <Package
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#78908A]"
              />

              <input
                type="text"
                value={trackingNumber}
                onChange={(event) =>
                  setTrackingNumber(event.target.value)
                }
                placeholder="Enter tracking number"
                className="w-full rounded-xl border border-[#DCE7E1] bg-[#FAFCFB] py-3.5 pl-12 pr-4 text-sm outline-none transition placeholder:text-[#9AAEA8] focus:border-[#0F4C45] focus:ring-2 focus:ring-[#0F4C45]/10"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#0F4C45] px-7 py-3.5 text-sm font-bold text-white transition hover:bg-[#0A3934] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2
                    size={18}
                    className="animate-spin"
                  />
                  Tracking...
                </>
              ) : (
                <>
                  <Search size={18} />
                  Track Shipment
                </>
              )}
            </button>
          </form>

          {error && (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle
                size={19}
                className="mt-0.5 shrink-0"
              />
              <p>{error}</p>
            </div>
          )}
        </section>

        {/* Shipment details */}
        {shipment && (
          <>
            {/* Status overview */}
            <section className="overflow-hidden rounded-3xl border border-[#E1EAE5] bg-white shadow-sm">
              <div className="flex flex-col gap-5 border-b border-[#E7EEEA] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#78908A]">
                    Tracking number
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <h3
                      className="break-all text-lg font-extrabold sm:text-xl"
                      style={display}
                    >
                      {shipment.tracking_number}
                    </h3>

                    <button
                      type="button"
                      onClick={handleCopy}
                      className="flex items-center gap-1.5 rounded-lg border border-[#DCE7E1] px-3 py-2 text-xs font-bold text-[#0F4C45] transition hover:bg-[#EDF5F1]"
                    >
                      <Copy size={14} />
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>

                <div
                  className={`inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${
                    currentStatus === "delivered"
                      ? "bg-green-100 text-green-800"
                      : currentStatus === "failed"
                        ? "bg-red-100 text-red-700"
                        : "bg-[#FFF3D9] text-[#946000]"
                  }`}
                >
                  {currentStatus === "failed" ? (
                    <AlertCircle size={17} />
                  ) : (
                    <CircleDot size={17} />
                  )}

                  {shipment.current_status_display ||
                    statusLabels[currentStatus] ||
                    currentStatus.replaceAll("_", " ")}
                </div>
              </div>

              {/* Progress */}
              <div className="p-5 sm:p-7">
                {currentStatus === "failed" ? (
                  <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                    <div className="flex items-center gap-2 font-bold">
                      <AlertCircle size={18} />
                      Delivery issue reported
                    </div>

                    <p className="mt-1">
                      Please contact the shipment support team
                      for further information.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="mb-3 flex justify-between text-xs font-semibold text-[#78908A]">
                      <span>Shipment progress</span>

                      <span>
                        {Math.round(progressPercentage)}%
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-[#E9F0EC]">
                      <div
                        className="h-full rounded-full bg-[#0F4C45] transition-all duration-500"
                        style={{
                          width: `${progressPercentage}%`,
                        }}
                      />
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-5">
                      {statusOrder.map((status, index) => {
                        const Icon = statusIcons[status];

                        const completed =
                          currentStatusIndex >= index;

                        return (
                          <div
                            key={status}
                            className="flex items-center gap-2 sm:flex-col sm:items-center sm:text-center"
                          >
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                                completed
                                  ? "bg-[#0F4C45] text-white"
                                  : "bg-[#EDF2EF] text-[#91A69F]"
                              }`}
                            >
                              <Icon size={17} />
                            </div>

                            <span
                              className={`text-xs font-semibold ${
                                completed
                                  ? "text-[#0F4C45]"
                                  : "text-[#91A69F]"
                              }`}
                            >
                              {statusLabels[status]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </section>

            {/* Origin and destination */}
            <section className="grid gap-5 md:grid-cols-2">
              <div className="rounded-3xl border border-[#E1EAE5] bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF4EE] text-[#0F4C45]">
                    <MapPin size={20} />
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#78908A]">
                      Origin
                    </p>

                    <h4
                      className="mt-1 font-bold"
                      style={display}
                    >
                      {shipment.origin || "Not available"}
                    </h4>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-[#E1EAE5] bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF3D9] text-[#946000]">
                    <Navigation size={20} />
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#78908A]">
                      Destination
                    </p>

                    <h4
                      className="mt-1 font-bold"
                      style={display}
                    >
                      {shipment.destination || "Not available"}
                    </h4>
                  </div>
                </div>
              </div>
            </section>

            {/* Shipment information */}
            <section className="grid gap-5 sm:grid-cols-2">
              <div className="rounded-3xl border border-[#E1EAE5] bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <CalendarDays
                    size={20}
                    className="text-[#0F4C45]"
                  />

                  <div>
                    <p className="text-xs font-semibold text-[#78908A]">
                      Shipment created
                    </p>

                    <p className="mt-1 font-bold">
                      {formatDate(shipment.created_at)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-[#E1EAE5] bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <Clock
                    size={20}
                    className="text-[#0F4C45]"
                  />

                  <div>
                    <p className="text-xs font-semibold text-[#78908A]">
                      Last updated
                    </p>

                    <p className="mt-1 font-bold">
                      {formatDate(shipment.updated_at)}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Shipment map */}
            <section className="space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <Navigation
                    size={21}
                    className="text-[#0F4C45]"
                  />

                  <h3
                    className="text-2xl font-extrabold tracking-tight"
                    style={display}
                  >
                    Shipment Map
                  </h3>
                </div>

                <p className="mt-2 text-sm text-[#5B7470]">
                  View the latest available GPS location and
                  recorded tracking points for this shipment.
                </p>
              </div>

              <ShipmentMap
                origin={shipment.origin_coordinates || null}
                destination={
                  shipment.destination_coordinates || null
                }
                currentLocation={currentLocation}
                trackingHistory={mapTrackingHistory}
              />

              {currentLocation && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#DCE7E1] bg-white p-4 text-sm">
                  <MapPin
                    size={17}
                    className="text-[#0F4C45]"
                  />

                  <span className="font-semibold">
                    Latest recorded location:
                  </span>

                  <span className="text-[#5B7470]">
                    {currentLocation.location_description ||
                      `${currentLocation.latitude}, ${currentLocation.longitude}`}
                  </span>
                </div>
              )}
            </section>

            {/* Tracking history */}
            <section className="rounded-3xl border border-[#E1EAE5] bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-7">
                <h3
                  className="text-2xl font-extrabold tracking-tight"
                  style={display}
                >
                  Tracking History
                </h3>

                <p className="mt-2 text-sm text-[#78908A]">
                  All recorded shipment updates.
                </p>
              </div>

              {trackingHistory.length > 0 ? (
                <div className="space-y-0">
                  {trackingHistory.map((event, index) => {
                    const Icon =
                      statusIcons[event.status] || CircleDot;

                    const eventDate =
                      event.occurred_at || event.created_at;

                    return (
                      <div
                        key={
                          event.id ||
                          `${event.status}-${index}`
                        }
                        className="relative flex gap-4 pb-7 last:pb-0"
                      >
                        {index !==
                          trackingHistory.length - 1 && (
                          <div className="absolute bottom-0 left-[17px] top-9 w-px bg-[#DCE7E1]" />
                        )}

                        <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF4EE] text-[#0F4C45]">
                          <Icon size={17} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-start">
                            <div>
                              <h4 className="font-bold text-[#0A2623]">
                                {event.status_display ||
                                  statusLabels[event.status] ||
                                  event.status?.replaceAll(
                                    "_",
                                    " "
                                  ) ||
                                  "Shipment Updated"}
                              </h4>

                              <p className="mt-1 text-sm text-[#78908A]">
                                {event.location_description ||
                                  "Location not provided"}
                              </p>
                            </div>

                            <div className="shrink-0 text-left sm:text-right">
                              <p className="text-xs font-semibold text-[#5B7470]">
                                {formatDate(eventDate)}
                              </p>

                              <p className="mt-1 text-xs text-[#91A69F]">
                                {formatTime(eventDate)}
                              </p>
                            </div>
                          </div>

                          {event.latitude != null &&
                            event.longitude != null && (
                              <p className="mt-2 text-xs text-[#91A69F]">
                                GPS: {event.latitude},{" "}
                                {event.longitude}
                              </p>
                            )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl bg-[#F5F8F6] p-8 text-center">
                  <Clock
                    size={28}
                    className="mx-auto text-[#91A69F]"
                  />

                  <p className="mt-3 font-semibold text-[#5B7470]">
                    No tracking history available yet.
                  </p>
                </div>
              )}
            </section>
          </>
        )}

        {/* Initial empty state */}
        {!shipment && !loading && !error && (
          <section className="rounded-3xl border border-dashed border-[#C9D9D1] bg-white px-6 py-14 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EDF5F1] text-[#0F4C45]">
              <Truck size={30} />
            </div>

            <h3
              className="mt-5 text-xl font-extrabold"
              style={display}
            >
              Ready to track your shipment?
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#78908A]">
              Enter your tracking number above to see the
              shipment status, location, and tracking history.
            </p>
          </section>
        )}
      </main>

      {!isLoggedIn && (
        <footer className="border-t border-[#E1EAE5] bg-white px-5 py-6 text-center text-xs text-[#78908A]">
          © {new Date().getFullYear()} ShipFlow. All rights
          reserved.
        </footer>
      )}
    </div>
  );

  return isLoggedIn ? (
    <DashboardLayout>{pageContent}</DashboardLayout>
  ) : (
    pageContent
  );
}

export default TrackShipment;
