import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Package, AlertCircle, Loader2 } from "lucide-react";
import api from "../services/api";
import DashboardLayout from "../components/DashboardLayout";
import { display } from "../styles";

const statusLabels = {
  created: "Created",
  picked_up: "Picked up",
  in_transit: "In transit",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  failed: "Failed",
};

const statusStyles = {
  created: "bg-[#0A2623]/10 text-[#5B7470]",
  picked_up: "bg-[#0F4C45]/10 text-[#0F4C45]",
  in_transit: "bg-[#FFB020]/25 text-[#7a4f00]",
  out_for_delivery: "bg-[#FFB020]/25 text-[#7a4f00]",
  delivered: "bg-[#0F4C45] text-white",
  failed: "bg-red-100 text-red-700",
};

const filters = ["all", "created", "in_transit", "out_for_delivery", "delivered", "failed"];

function MyShipments() {
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get("shipments/"); // change if your list URL differs
        setShipments(Array.isArray(res.data) ? res.data : res.data.results || []);
      } catch (err) {
        setError(
          err.response?.status === 401
            ? "Your session has expired. Please log in again."
            : "Could not load your shipments. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shipments.filter((s) => {
      const matchesFilter = filter === "all" || s.status === filter;
      const matchesQuery =
        !q ||
        [s.tracking_number, s.origin, s.destination]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));
      return matchesFilter && matchesQuery;
    });
  }, [shipments, query, filter]);

  const formatDate = (d) => (d ? new Date(d).toLocaleDateString() : "N/A");

  return (
    <DashboardLayout>
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl" style={display}>
            My shipments
          </h1>
          <p className="mt-3 text-[#5B7470]">Every shipment you have created.</p>
        </div>

        <Link
          to="/create-shipment"
          className="flex items-center justify-center gap-2 rounded-xl bg-[#FFB020] px-6 py-4 font-bold text-[#0A2623] hover:bg-[#ffc14d]"
        >
          <Plus size={20} />
          Create shipment
        </Link>
      </div>

      {/* Search and filters */}
      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="flex flex-1 items-center gap-3 rounded-xl bg-white px-4 shadow-[0_8px_30px_rgba(10,38,35,0.06)]">
          <Search size={18} className="text-[#5B7470]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by tracking number, origin or destination"
            className="w-full bg-transparent py-3.5 outline-none placeholder:text-[#5B7470]/60"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                filter === f
                  ? "bg-[#0A2623] text-white"
                  : "bg-white text-[#5B7470] hover:text-[#0A2623]"
              }`}
            >
              {f === "all" ? "All" : statusLabels[f]}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="mt-6 overflow-hidden rounded-2xl bg-white shadow-[0_8px_30px_rgba(10,38,35,0.06)]">
        {loading ? (
          <div className="flex items-center justify-center gap-3 py-20 text-[#5B7470]">
            <Loader2 className="animate-spin" /> Loading shipments
          </div>
        ) : error ? (
          <div role="alert" className="flex items-center gap-3 p-6 font-medium text-red-700">
            <AlertCircle size={20} /> {error}
          </div>
        ) : visible.length === 0 ? (
          <div className="py-20 text-center text-[#5B7470]">
            <Package size={36} className="mx-auto mb-3" />
            <p className="font-semibold text-[#0A2623]">
              {shipments.length === 0 ? "No shipments yet" : "No shipments match your search"}
            </p>
            {shipments.length === 0 && (
              <Link to="/create-shipment" className="mt-2 inline-block font-semibold text-[#0F4C45] hover:underline">
                Create your first shipment
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead className="bg-[#EDF2EF] text-sm text-[#5B7470]">
                <tr>
                  <th className="px-6 py-4 font-semibold">Tracking number</th>
                  <th className="px-6 py-4 font-semibold">Route</th>
                  <th className="px-6 py-4 font-semibold">Created</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((s) => (
                  <tr key={s.id || s.tracking_number} className="border-t border-[#0A2623]/10 hover:bg-[#EDF2EF]/50">
                    <td className="max-w-[16rem] truncate px-6 py-5 font-semibold">{s.tracking_number}</td>
                    <td className="px-6 py-5">
                      {s.origin}
                      <span className="mx-2 text-[#5B7470]">→</span>
                      {s.destination}
                    </td>
                    <td className="px-6 py-5 text-[#5B7470]">{formatDate(s.created_at)}</td>
                    <td className="px-6 py-5">
                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                          statusStyles[s.status] || "bg-[#0A2623]/10 text-[#5B7470]"
                        }`}
                      >
                        {statusLabels[s.status] || s.status}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <Link
                        to={`/track?tracking_number=${encodeURIComponent(s.tracking_number)}`}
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
    </DashboardLayout>
  );
}

export default MyShipments;