
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  MapPin,
  ArrowRight,
  Loader2,
  CheckCircle2,
  Copy,
  Package,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";
import DashboardLayout from "../components/DashboardLayout";
import { display } from "../styles";

function CreateShipment() {
  const [formData, setFormData] = useState({
    origin: "",
    destination: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null);
  const [copied, setCopied] = useState(false);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  // Create shipment API
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    const origin = formData.origin.trim();
    const destination = formData.destination.trim();

    if (!origin || !destination) {
      setError("Please enter both origin and destination.");
      return;
    }

    if (origin.toLowerCase() === destination.toLowerCase()) {
      setError("Origin and destination cannot be the same.");
      return;
    }

    setLoading(true);

    try {
      // POST: /api/shipments/create/
      const response = await api.post("shipments/create/", {
        origin: origin,
        destination: destination,
      });

      setCreated(response.data);

    } catch (err) {
      const data = err.response?.data;

      if (err.response?.status === 401) {
        setError("Your session has expired. Please log in again.");
      } else if (err.response?.status === 403) {
        setError("You do not have permission to create a shipment.");
      } else {
        const firstError =
          data && typeof data === "object"
            ? Object.values(data).flat()[0]
            : null;

        setError(
          data?.detail ||
          data?.error ||
          firstError ||
          "Unable to create shipment. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // Copy tracking number
  const handleCopy = async () => {
    if (!created?.tracking_number) return;

    try {
      await navigator.clipboard.writeText(
        created.tracking_number
      );

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);

    } catch {
      setError("Unable to copy tracking number.");
    }
  };

  // Create another shipment
  const handleCreateAnother = () => {
    setCreated(null);

    setFormData({
      origin: "",
      destination: "",
    });

    setError("");
    setCopied(false);
  };

  const field =
    "flex items-center rounded-xl border border-[#0A2623]/15 bg-white px-4 transition focus-within:border-[#0F4C45] focus-within:ring-2 focus-within:ring-[#0F4C45]/20";

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-5xl">

        {/* Page heading */}
        <div className="mb-8">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#0F4C45]">
            <Package size={18} />
            Shipment Management
          </div>

          <h1
            className="text-4xl font-extrabold tracking-tight md:text-5xl"
            style={display}
          >
            Create shipment
          </h1>

          <p className="mt-3 text-[#5B7470]">
            Enter your shipment details and generate a unique
            tracking number.
          </p>
        </div>

        {/* Success screen */}
        {created ? (
          <div className="max-w-xl overflow-hidden rounded-3xl bg-[#0A2623] text-white shadow-[0_30px_60px_rgba(10,38,35,0.25)]">

            <div className="p-8 md:p-10">

              <div className="flex items-center gap-3 text-[#FFB020]">
                <CheckCircle2 size={28} />

                <span className="text-lg font-bold">
                  Shipment created successfully!
                </span>
              </div>

              <p className="mt-8 text-sm text-white/60">
                Your tracking number
              </p>

              <p
                className="mt-2 break-all text-2xl font-bold md:text-3xl"
                style={display}
              >
                {created.tracking_number}
              </p>

              <div className="mt-6 flex items-center gap-3 text-white/80">
                <MapPin className="shrink-0 text-[#FFB020]" />

                <span>
                  {created.origin}
                  <span className="mx-2 text-[#FFB020]">→</span>
                  {created.destination}
                </span>
              </div>

              <div className="mt-3 text-sm text-white/50">
                Status: {created.status || "created"}
              </div>

              <button
                type="button"
                onClick={handleCopy}
                className="mt-8 flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-semibold transition hover:bg-white/20"
              >
                {copied ? (
                  <CheckCircle2 size={17} />
                ) : (
                  <Copy size={17} />
                )}

                {copied
                  ? "Tracking number copied"
                  : "Copy tracking number"}
              </button>
            </div>

            {/* Success actions */}
            <div className="flex flex-col border-t border-white/15 sm:flex-row">

              <Link
                to={`/track?tracking_number=${encodeURIComponent(
                  created.tracking_number
                )}`}
                className="flex flex-1 items-center justify-between px-8 py-5 font-semibold text-[#FFB020] transition hover:bg-white/5"
              >
                Track shipment
                <ArrowRight size={18} />
              </Link>

              <Link
                to="/my-shipments"
                className="flex flex-1 items-center justify-between border-t border-white/15 px-8 py-5 font-semibold transition hover:bg-white/5 sm:border-l sm:border-t-0"
              >
                My shipments
                <ArrowRight size={18} />
              </Link>

            </div>

            <div className="border-t border-white/15 p-5">
              <button
                type="button"
                onClick={handleCreateAnother}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 py-3 text-sm font-semibold transition hover:bg-white/10"
              >
                <RefreshCw size={16} />
                Create another shipment
              </button>
            </div>

          </div>
        ) : (

          /* Create shipment form */
          <form
            onSubmit={handleSubmit}
            className="max-w-xl space-y-6 rounded-3xl bg-white p-8 shadow-[0_20px_50px_rgba(10,38,35,0.1)] md:p-10"
          >

            <div>
              <h2
                className="text-2xl font-bold text-[#0A2623]"
                style={display}
              >
                Shipment details
              </h2>

              <p className="mt-2 text-sm text-[#5B7470]">
                Provide the pickup and delivery locations.
              </p>
            </div>

            {/* Error message */}
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
              >
                {error}
              </div>
            )}

            {/* Origin */}
            <div>
              <label
                htmlFor="origin"
                className="mb-2 block text-sm font-semibold text-[#0A2623]"
              >
                Origin
              </label>

              <div className={field}>
                <MapPin
                  size={20}
                  className="shrink-0 text-[#0F4C45]"
                />

                <input
                  id="origin"
                  name="origin"
                  type="text"
                  value={formData.origin}
                  onChange={handleChange}
                  placeholder="Where is it picked up from?"
                  required
                  maxLength={255}
                  disabled={loading}
                  className="w-full bg-transparent px-3 py-4 outline-none placeholder:text-[#5B7470]/60 disabled:opacity-60"
                />
              </div>
            </div>

            {/* Destination */}
            <div>
              <label
                htmlFor="destination"
                className="mb-2 block text-sm font-semibold text-[#0A2623]"
              >
                Destination
              </label>

              <div className={field}>
                <MapPin
                  size={20}
                  className="shrink-0 text-[#FFB020]"
                />

                <input
                  id="destination"
                  name="destination"
                  type="text"
                  value={formData.destination}
                  onChange={handleChange}
                  placeholder="Where is it going?"
                  required
                  maxLength={255}
                  disabled={loading}
                  className="w-full bg-transparent px-3 py-4 outline-none placeholder:text-[#5B7470]/60 disabled:opacity-60"
                />
              </div>
            </div>

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#FFB020] py-4 font-bold text-[#0A2623] transition hover:bg-[#ffc14d] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A2623]"
            >
              {loading ? (
                <>
                  <Loader2
                    size={20}
                    className="animate-spin"
                  />
                  Creating shipment...
                </>
              ) : (
                <>
                  Create shipment
                  <ArrowRight size={20} />
                </>
              )}
            </button>

            <p className="text-center text-xs text-[#5B7470]">
              A unique tracking number will be generated automatically.
            </p>

          </form>
        )}
      </div>
    </DashboardLayout>
  );
}

export default CreateShipment;
