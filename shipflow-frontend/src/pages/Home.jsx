
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Truck,
  Package,
  ShieldCheck,
  Clock,
  ArrowRight,
  MapPin,
  Menu,
  X,
  Search,
  CheckCircle2,
  Loader2,
  Navigation,
  AlertCircle,
  Copy,
} from "lucide-react";

import api from "../services/api";
import ShipmentMap from "../components/ShipmentMap";

const display = {
  fontFamily: "'Bricolage Grotesque', 'Segoe UI', sans-serif",
};

const STAGES = [
  { key: "created", label: "Created", icon: Package },
  { key: "picked_up", label: "Picked up", icon: MapPin },
  { key: "in_transit", label: "In transit", icon: Truck },
  { key: "out_for_delivery", label: "Out for delivery", icon: Navigation },
  { key: "delivered", label: "Delivered", icon: CheckCircle2 },
];

const STATUS_LABELS = {
  created: "Shipment Created",
  picked_up: "Picked Up",
  in_transit: "In Transit",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  failed: "Delivery Failed",
};

const normalize = (value = "") =>
  String(value).trim().toLowerCase().replace(/[\s-]+/g, "_");

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

function Home() {
  const [trackingNumber, setTrackingNumber] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [shipment, setShipment] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleTrack = async (event) => {
    event.preventDefault();

    const id = trackingNumber.trim();

    if (!id) {
      setError("Enter a tracking number to continue.");
      setShipment(null);
      return;
    }

    setLoading(true);
    setError("");
    setShipment(null);

    try {
      const response = await api.get(
        `shipments/track/${encodeURIComponent(id)}/`
      );

      setShipment(response.data);
    } catch (err) {
      const statusCode = err.response?.status;

      if (statusCode === 404) {
        setError("No shipment found for this tracking number.");
      } else if (statusCode === 401 || statusCode === 403) {
        setError("You do not have permission to view this shipment.");
      } else {
        setError(
          err.response?.data?.detail ||
          err.response?.data?.error ||
          "Unable to connect to the server. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!shipment?.tracking_number) return;

    try {
      await navigator.clipboard.writeText(shipment.tracking_number);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy tracking number.");
    }
  };

  return (
    <div
      className="min-h-screen bg-[#EDF2EF] text-[#0A2623]"
      style={{ fontFamily: "'DM Sans', 'Segoe UI', sans-serif" }}
    >
      {/* NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-[#0A2623]/10 bg-[#EDF2EF]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <Link to="/" className="flex items-center gap-3">
            <div className="rounded-xl bg-[#0F4C45] p-2.5 text-[#FFB020]">
              <Truck size={24} />
            </div>

            <div>
              <span
                className="text-2xl font-extrabold tracking-tight"
                style={display}
              >
                ShipFlow
              </span>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5B7470]">
                Shipment tracking
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            <a href="#services" className="font-medium text-[#5B7470] hover:text-[#0A2623]">
              Services
            </a>

            <a href="#tracking" className="font-medium text-[#5B7470] hover:text-[#0A2623]">
              Tracking
            </a>

            <a href="#about" className="font-medium text-[#5B7470] hover:text-[#0A2623]">
              About
            </a>

            <Link to="/login" className="font-medium text-[#5B7470] hover:text-[#0A2623]">
              Log in
            </Link>

            <Link
              to="/register"
              className="rounded-full bg-[#0A2623] px-6 py-3 font-bold text-white transition hover:bg-[#0F4C45]"
            >
              Create account
            </Link>
          </nav>

          <button
            className="rounded-lg p-2 md:hidden"
            aria-label="Toggle menu"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            {mobileMenu ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {mobileMenu && (
          <div className="flex flex-col gap-5 border-t border-[#0A2623]/10 bg-[#EDF2EF] px-6 py-6 md:hidden">
            <a href="#services" onClick={() => setMobileMenu(false)}>Services</a>
            <a href="#tracking" onClick={() => setMobileMenu(false)}>Tracking</a>
            <a href="#about" onClick={() => setMobileMenu(false)}>About</a>
            <Link to="/login">Log in</Link>
            <Link to="/register" className="font-bold text-[#0F4C45]">
              Create account
            </Link>
          </div>
        )}
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 pb-20 pt-16 md:grid-cols-2 md:pb-28 md:pt-24">

          <div className="relative z-10">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#0F4C45]/15 bg-white px-4 py-2 text-xs font-bold text-[#0F4C45]">
              <span className="h-2 w-2 rounded-full bg-[#FFB020]" />
              SMART SHIPPING. SIMPLE TRACKING.
            </div>

            <h1
              className="max-w-2xl text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl"
              style={display}
            >
              Your shipment.
              <span className="block text-[#0F4C45]">
                Every step.
              </span>
              <span className="block">In view.</span>
            </h1>

            <p className="mt-7 max-w-lg text-base leading-8 text-[#5B7470] sm:text-lg">
              Stay informed from pickup to delivery. Track your
              shipment, follow its journey, and see the latest
              available location with ShipFlow.
            </p>

            {/* TRACKING FORM */}
            <form
              id="tracking"
              onSubmit={handleTrack}
              className="mt-10 max-w-xl"
            >
              <label
                htmlFor="tracking"
                className="mb-3 block text-sm font-bold"
              >
                Track your package
              </label>

              <div className="flex flex-col gap-3 rounded-2xl border border-[#E1EAE5] bg-white p-2 shadow-[0_15px_45px_rgba(10,38,35,0.09)] sm:flex-row">
                <div className="flex min-w-0 flex-1 items-center gap-3 px-4">
                  <Search size={20} className="shrink-0 text-[#5B7470]" />

                  <input
                    id="tracking"
                    type="text"
                    value={trackingNumber}
                    onChange={(event) => setTrackingNumber(event.target.value)}
                    placeholder="Enter your tracking UUID"
                    className="w-full min-w-0 bg-transparent py-3.5 text-sm outline-none placeholder:text-[#9AAEA8]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#FFB020] px-7 py-4 font-extrabold text-[#0A2623] transition hover:bg-[#ffc14d] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <Loader2 size={19} className="animate-spin" />
                  ) : (
                    <ArrowRight size={19} />
                  )}

                  {loading ? "Searching..." : "Track shipment"}
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                  <AlertCircle size={19} className="mt-0.5 shrink-0" />
                  {error}
                </div>
              )}
            </form>

            <div className="mt-8 flex flex-wrap gap-6 text-xs font-semibold text-[#5B7470]">
              <span className="flex items-center gap-2">
                <ShieldCheck size={17} className="text-[#0F4C45]" />
                Secure tracking
              </span>

              <span className="flex items-center gap-2">
                <MapPin size={17} className="text-[#0F4C45]" />
                GPS updates
              </span>
            </div>
          </div>

          {/* HERO VISUAL */}
          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-[#FFB020]/20 blur-3xl" />
            <div className="absolute -bottom-10 -left-10 h-56 w-56 rounded-full bg-[#0F4C45]/15 blur-3xl" />

            <div className="relative overflow-hidden rounded-[2rem] bg-[#0A2623] p-6 text-white shadow-[0_30px_80px_rgba(10,38,35,0.22)] sm:p-8">

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/45">
                    ShipFlow logistics
                  </p>

                  <h3 className="mt-2 text-2xl font-extrabold" style={display}>
                    Shipment journey
                  </h3>
                </div>

                <div className="rounded-xl bg-white/10 p-3 text-[#FFB020]">
                  <Truck size={25} />
                </div>
              </div>

              <div className="relative mt-8 overflow-hidden rounded-2xl border border-white/10 bg-[#123B35]">
                <div className="absolute inset-0 opacity-40">
                  <div className="absolute left-[15%] top-0 h-full w-px bg-white/20" />
                  <div className="absolute left-[45%] top-0 h-full w-px bg-white/20" />
                  <div className="absolute left-[75%] top-0 h-full w-px bg-white/20" />
                  <div className="absolute left-0 top-[30%] h-px w-full bg-white/20" />
                  <div className="absolute left-0 top-[65%] h-px w-full bg-white/20" />
                </div>

                <div className="relative flex h-64 items-center justify-center">
                  <svg viewBox="0 0 500 250" className="h-full w-full">
                    <path
                      d="M65 180 C130 40, 190 220, 265 115 S370 45, 440 80"
                      stroke="#FFB020"
                      strokeWidth="4"
                      strokeDasharray="9 9"
                      fill="none"
                    />

                    <circle cx="65" cy="180" r="10" fill="#FFB020" />
                    <circle cx="265" cy="115" r="10" fill="#FFFFFF" />
                    <circle cx="440" cy="80" r="10" fill="#FFB020" />

                    <circle cx="65" cy="180" r="19" fill="#FFB020" opacity=".18" />
                    <circle cx="265" cy="115" r="19" fill="#FFFFFF" opacity=".15" />
                    <circle cx="440" cy="80" r="19" fill="#FFB020" opacity=".18" />

                    <text x="65" y="215" textAnchor="middle" fill="white" fontSize="12">
                      Origin
                    </text>
                    <text x="265" y="150" textAnchor="middle" fill="white" fontSize="12">
                      In transit
                    </text>
                    <text x="440" y="50" textAnchor="middle" fill="white" fontSize="12">
                      Destination
                    </text>
                  </svg>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-white/5 p-4">
                  <MapPin size={18} className="text-[#FFB020]" />
                  <p className="mt-3 text-xs text-white/50">Location updates</p>
                  <p className="mt-1 font-bold">GPS tracking</p>
                </div>

                <div className="rounded-xl bg-white/5 p-4">
                  <Clock size={18} className="text-[#FFB020]" />
                  <p className="mt-3 text-xs text-white/50">Shipment status</p>
                  <p className="mt-1 font-bold">Every milestone</p>
                </div>
              </div>

              <p className="mt-5 text-center text-xs text-white/40">
                Illustrative shipment journey
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE TRACKING RESULT */}
      {shipment && (
        <section className="bg-white py-20">
          <div className="mx-auto max-w-7xl space-y-8 px-6">

            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#0F4C45]">
                Tracking result
              </p>

              <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl" style={display}>
                Your shipment journey
              </h2>

              <p className="mt-2 text-[#5B7470]">
                Latest available shipment information and recorded GPS locations.
              </p>
            </div>

            <TrackingResult
              shipment={shipment}
              onCopy={handleCopy}
              copied={copied}
            />
          </div>
        </section>
      )}

      {/* SERVICES */}
      <section id="services" className="bg-white py-24">
        <div className="mx-auto grid max-w-7xl gap-14 px-6 md:grid-cols-[0.8fr_1.2fr]">

          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#0F4C45]">
              Our services
            </p>

            <h2
              className="mt-4 text-4xl font-extrabold tracking-tight md:text-5xl"
              style={display}
            >
              What ShipFlow does for you
            </h2>

            <p className="mt-5 max-w-sm leading-8 text-[#5B7470]">
              Shipping without the guesswork, from first scan
              to final delivery.
            </p>
          </div>

          <div className="divide-y divide-[#0A2623]/10 border-y border-[#0A2623]/10">
            <ServiceRow
              icon={<Truck size={26} />}
              title="Fast delivery"
              description="Shipments keep moving, and every handover is logged."
            />

            <ServiceRow
              icon={<MapPin size={26} />}
              title="GPS shipment tracking"
              description="Follow recorded shipment locations and see the latest available stop."
            />

            <ServiceRow
              icon={<ShieldCheck size={26} />}
              title="Secure shipping"
              description="Your account and shipment details stay protected."
            />
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="bg-[#0F4C45] py-24 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 md:grid-cols-2">

          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFB020]">
              About ShipFlow
            </p>

            <h2
              className="mt-4 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl"
              style={display}
            >
              One place for every shipment, from booking to doorstep.
            </h2>

            <p className="mt-6 max-w-md leading-8 text-white/75">
              ShipFlow brings shipment creation, tracking updates,
              and delivery progress together in one organized platform.
            </p>

            <Link
              to="/register"
              className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#FFB020] px-7 py-4 font-extrabold text-[#0A2623] transition hover:bg-[#ffc14d]"
            >
              Get started
              <ArrowRight size={19} />
            </Link>
          </div>

          <dl className="grid grid-cols-2 gap-x-8 gap-y-12">
            <Feature
              icon={<Clock />}
              title="Live updates"
              text="See recorded progress as it happens."
            />

            <Feature
              icon={<ShieldCheck />}
              title="Secure access"
              text="Private accounts and data."
            />

            <Feature
              icon={<Package />}
              title="Easy lookup"
              text="Find a shipment by its UUID."
            />

            <Feature
              icon={<Truck />}
              title="Organized logistics"
              text="Every shipment in one list."
            />
          </dl>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#0A2623] px-6 py-10 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 md:flex-row md:items-center">

          <div className="flex items-center gap-3">
            <Truck className="text-[#FFB020]" size={27} />

            <span className="text-xl font-extrabold" style={display}>
              ShipFlow
            </span>
          </div>

          <p className="text-sm text-white/55">
            © {new Date().getFullYear()} ShipFlow. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

/* -------------------------------------------------------
   TRACKING RESULT
-------------------------------------------------------- */

function TrackingResult({ shipment, onCopy, copied }) {
  const status = normalize(shipment.status);
  const currentIndex = STAGES.findIndex((stage) => stage.key === status);
  const history = shipment.tracking_history || shipment.tracking_events || [];

  const sortedHistory = [...history].sort(
    (a, b) =>
      new Date(a.occurred_at || a.created_at || 0) -
      new Date(b.occurred_at || b.created_at || 0)
  );

  const currentLocation = [...sortedHistory]
    .reverse()
    .find(
      (event) =>
        event.latitude != null &&
        event.longitude != null
    ) || null;

  const trackingId = shipment.tracking_number;

  return (
    <div className="space-y-8">

      {/* SHIPMENT INFO */}
      <div className="grid gap-5 md:grid-cols-3">

        <div className="rounded-2xl border border-[#E1EAE5] bg-[#F7FAF8] p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#78908A]">
            Tracking number
          </p>

          <div className="mt-3 flex items-center gap-2">
            <p className="break-all font-bold">{trackingId}</p>

            <button
              type="button"
              onClick={onCopy}
              title="Copy tracking number"
              className="shrink-0 rounded-lg p-2 text-[#0F4C45] hover:bg-[#EAF4EE]"
            >
              <Copy size={17} />
            </button>
          </div>

          {copied && (
            <p className="mt-2 text-xs font-semibold text-[#0F4C45]">
              Copied!
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[#E1EAE5] bg-[#F7FAF8] p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#78908A]">
            Current status
          </p>

          <p className="mt-3 font-extrabold text-[#0F4C45]">
            {STATUS_LABELS[status] || status}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E1EAE5] bg-[#F7FAF8] p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#78908A]">
            Last updated
          </p>

          <p className="mt-3 font-bold">
            {formatDate(shipment.updated_at)}
          </p>
        </div>
      </div>

      {/* ROUTE */}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex items-center gap-4 rounded-2xl border border-[#E1EAE5] p-6">
          <div className="rounded-xl bg-[#EAF4EE] p-3 text-[#0F4C45]">
            <MapPin size={23} />
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#78908A]">
              Origin
            </p>
            <p className="mt-1 font-bold">
              {shipment.origin || "Not available"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-[#E1EAE5] p-6">
          <div className="rounded-xl bg-[#FFF3D9] p-3 text-[#946000]">
            <Navigation size={23} />
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#78908A]">
              Destination
            </p>
            <p className="mt-1 font-bold">
              {shipment.destination || "Not available"}
            </p>
          </div>
        </div>
      </div>

      {/* PROGRESS */}
      <div className="rounded-3xl border border-[#E1EAE5] bg-white p-6 sm:p-8">
        <h3 className="text-xl font-extrabold" style={display}>
          Shipment progress
        </h3>

        {status === "failed" ? (
          <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="mr-2 inline" size={18} />
            Delivery failed. Please contact the support team.
          </div>
        ) : (
          <>
            <div className="mt-6 h-2 overflow-hidden rounded-full bg-[#EDF2EF]">
              <div
                className="h-full rounded-full bg-[#0F4C45] transition-all"
                style={{
                  width: `${
                    currentIndex < 0
                      ? 0
                      : (currentIndex / (STAGES.length - 1)) * 100
                  }%`,
                }}
              />
            </div>

            <div className="mt-7 grid grid-cols-2 gap-5 sm:grid-cols-5">
              {STAGES.map((stage, index) => {
                const Icon = stage.icon;
                const complete = currentIndex >= index;

                return (
                  <div key={stage.key} className="flex items-center gap-3 sm:flex-col sm:text-center">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                        complete
                          ? "bg-[#0F4C45] text-white"
                          : "bg-[#EDF2EF] text-[#91A69F]"
                      }`}
                    >
                      <Icon size={18} />
                    </div>

                    <span className={`text-xs font-bold ${
                      complete ? "text-[#0F4C45]" : "text-[#91A69F]"
                    }`}>
                      {stage.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* MAP */}
      <div className="space-y-5">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#0F4C45]">
            Shipment location
          </p>

          <h3 className="mt-2 text-2xl font-extrabold" style={display}>
            Follow your shipment on the map
          </h3>

          <p className="mt-2 text-sm leading-6 text-[#78908A]">
            The map displays the GPS coordinates recorded in shipment tracking events.
          </p>
        </div>

        <ShipmentMap
          origin={shipment.origin_coordinates || null}
          destination={shipment.destination_coordinates || null}
          currentLocation={currentLocation}
          trackingHistory={sortedHistory}
        />

        {currentLocation && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#EAF4EE] p-4 text-sm text-[#0F4C45]">
            <MapPin size={18} />
            <span className="font-bold">Latest GPS location:</span>
            <span>
              {currentLocation.location_description ||
                `${currentLocation.latitude}, ${currentLocation.longitude}`}
            </span>
          </div>
        )}
      </div>

      {/* HISTORY */}
      <div className="rounded-3xl border border-[#E1EAE5] bg-white p-6 sm:p-8">
        <h3 className="text-2xl font-extrabold" style={display}>
          Tracking history
        </h3>

        <p className="mt-2 text-sm text-[#78908A]">
          Recorded shipment activity.
        </p>

        {history.length > 0 ? (
          <div className="mt-8 space-y-0">
            {[...history]
              .sort(
                (a, b) =>
                  new Date(b.occurred_at || b.created_at || 0) -
                  new Date(a.occurred_at || a.created_at || 0)
              )
              .map((event, index) => (
                <div
                  key={event.id || index}
                  className="relative flex gap-4 pb-7 last:pb-0"
                >
                  {index !== history.length - 1 && (
                    <div className="absolute bottom-0 left-4 top-9 w-px bg-[#DCE7E1]" />
                  )}

                  <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF4EE] text-[#0F4C45]">
                    <CheckCircle2 size={17} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-bold">
                      {STATUS_LABELS[normalize(event.status)] ||
                        event.status ||
                        "Shipment updated"}
                    </p>

                    <p className="mt-1 text-sm text-[#78908A]">
                      {event.location_description || "Location not provided"}
                    </p>

                    <p className="mt-2 text-xs text-[#91A69F]">
                      {formatDate(event.occurred_at || event.created_at)}
                    </p>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <p className="mt-6 rounded-xl bg-[#F7FAF8] p-5 text-sm text-[#78908A]">
            No tracking events have been recorded yet.
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to={`/track?tracking=${encodeURIComponent(trackingId || "")}`}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F4C45] px-6 py-3 font-bold text-white transition hover:bg-[#0A3934]"
        >
          View full tracking page
          <ArrowRight size={18} />
        </Link>
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   SERVICE ROW
-------------------------------------------------------- */

function ServiceRow({ icon, title, description }) {
  return (
    <div className="flex items-start gap-6 py-8">
      <div className="rounded-xl bg-[#EDF2EF] p-3 text-[#0F4C45]">
        {icon}
      </div>

      <div>
        <h3 className="text-xl font-bold" style={display}>
          {title}
        </h3>

        <p className="mt-2 max-w-md leading-7 text-[#5B7470]">
          {description}
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------
   FEATURES
-------------------------------------------------------- */

function Feature({ icon, title, text }) {
  return (
    <div>
      <div className="text-[#FFB020]">{icon}</div>

      <dt className="mt-3 font-bold" style={display}>
        {title}
      </dt>

      <dd className="mt-1 text-sm leading-6 text-white/70">
        {text}
      </dd>
    </div>
  );
}

export default Home;
