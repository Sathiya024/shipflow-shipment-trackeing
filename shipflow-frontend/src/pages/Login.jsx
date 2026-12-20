
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Truck,
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  MapPin,
  Package,
  CheckCircle2,
  Menu,
  X,
  Loader2,
} from "lucide-react";

import api from "../services/api";

const display = {
  fontFamily: "'Bricolage Grotesque', 'Segoe UI', sans-serif",
};

const STAGES = [
  { label: "Picked up", icon: MapPin },
  { label: "In transit", icon: Truck },
  { label: "Out for delivery", icon: Package },
  { label: "Delivered", icon: CheckCircle2 },
];

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.username.trim() || !formData.password.trim()) {
      setError("Enter your username and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("accounts/login/", {
        username: formData.username.trim(),
        password: formData.password,
      });

      const data = response.data;

      // Get token from backend response
      const access =
        data.access || data.token || data.access_token;

      const refresh = data.refresh || data.refresh_token;

      const user = data.user;

      if (!access) {
        throw new Error("Access token was not returned by the server.");
      }

      if (!user || !user.role) {
        throw new Error(
          "User information or role is missing from the login response."
        );
      }

      // Store authentication details
      localStorage.setItem("access_token", access);

      if (refresh) {
        localStorage.setItem("refresh_token", refresh);
      } else {
        localStorage.removeItem("refresh_token");
      }

      localStorage.setItem("user", JSON.stringify(user));

      // Redirect based on user role
      switch (user.role) {
        case "admin":
          navigate("/admin-dashboard", { replace: true });
          break;

        case "delivery_staff":
          navigate("/delivery-dashboard", { replace: true });
          break;

        case "customer":
          navigate("/dashboard", { replace: true });
          break;

        default:
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          localStorage.removeItem("user");

          setError("Your account has an invalid user role.");
      }
    } catch (err) {
      console.error("Login error:", err);

      const d = err.response?.data;

      if (!err.response) {
        setError(
          err.message ||
          "Cannot reach the server. Check that the backend is running."
        );
      } else if (
        d?.error ||
        d?.detail ||
        d?.message
      ) {
        setError(d.error || d.detail || d.message);
      } else if (d?.non_field_errors?.length) {
        setError(d.non_field_errors[0]);
      } else if (
        err.response.status === 401 ||
        err.response.status === 400
      ) {
        setError("Invalid username or password.");
      } else {
        setError("Login failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const field =
    "flex items-center rounded-xl border border-[#0A2623]/15 bg-white px-4 focus-within:border-[#0F4C45] focus-within:ring-2 focus-within:ring-[#0F4C45]/20";

  return (
    <div
      className="flex min-h-screen flex-col bg-[#EDF2EF] text-[#0A2623]"
      style={{ fontFamily: "'DM Sans', 'Segoe UI', sans-serif" }}
    >
      {/* Navbar */}
      <header className="bg-[#EDF2EF]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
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

          <nav className="hidden items-center gap-8 md:flex">
            <Link to="/" className="font-medium text-[#5B7470] hover:text-[#0A2623]">
              Home
            </Link>

            <Link to="/#services" className="font-medium text-[#5B7470] hover:text-[#0A2623]">
              Services
            </Link>

            <Link to="/#about" className="font-medium text-[#5B7470] hover:text-[#0A2623]">
              About
            </Link>

            <Link to="/login" className="font-semibold text-[#0A2623]">
              Log in
            </Link>

            <Link
              to="/register"
              className="rounded-full bg-[#0A2623] px-5 py-2.5 font-semibold text-white hover:bg-[#0F4C45]"
            >
              Create account
            </Link>
          </nav>

          <button
            className="md:hidden"
            aria-label="Toggle menu"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            {mobileMenu ? <X /> : <Menu />}
          </button>
        </div>

        {mobileMenu && (
          <div className="flex flex-col gap-4 border-t border-[#0A2623]/10 px-6 py-5 md:hidden">
            <Link to="/" onClick={() => setMobileMenu(false)}>Home</Link>
            <Link to="/#services" onClick={() => setMobileMenu(false)}>Services</Link>
            <Link to="/#about" onClick={() => setMobileMenu(false)}>About</Link>
            <Link to="/register" onClick={() => setMobileMenu(false)}>Create account</Link>
          </div>
        )}
      </header>

      {/* Main */}
      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-14 px-6 pb-24 pt-10 md:grid-cols-[1.1fr_0.9fr] md:pt-16">

        {/* Left section */}
        <section>
          <h1
            className="text-5xl font-extrabold leading-[1.02] tracking-tight md:text-7xl"
            style={display}
          >
            Welcome back. Your shipments are waiting.
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-8 text-[#5B7470]">
            Log in to create shipments, follow their progress and see every
            update in one place.
          </p>

          <div className="mt-10 hidden max-w-md overflow-hidden rounded-3xl bg-[#0A2623] p-8 text-white shadow-[0_30px_60px_rgba(10,38,35,0.25)] md:block">
            <p className="text-sm text-white/60">
              Every shipment follows
            </p>

            <p className="mt-1 text-2xl font-bold" style={display}>
              Four clear stages
            </p>

            <ol className="mt-6 space-y-5 border-l-2 border-white/15 pl-8">
              {STAGES.map(({ label, icon: Icon }, i) => (
                <li key={label} className="relative flex items-center gap-3">
                  <span
                    className={`absolute -left-[3.15rem] flex h-8 w-8 items-center justify-center rounded-full ${
                      i === 1
                        ? "bg-[#FFB020] text-[#0A2623]"
                        : "bg-white/10 text-white/70"
                    }`}
                  >
                    <Icon size={16} />
                  </span>

                  <span className={i === 1 ? "font-semibold" : "text-white/70"}>
                    {label}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Login form */}
        <section className="w-full max-w-md justify-self-center rounded-3xl bg-white p-8 shadow-[0_20px_50px_rgba(10,38,35,0.1)] md:justify-self-end md:p-10">
          <h2 className="text-3xl font-extrabold tracking-tight" style={display}>
            Log in
          </h2>

          <p className="mt-3 text-[#5B7470]">
            Enter your details to access your account.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg bg-red-50 p-4 text-sm font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <div>
              <label htmlFor="username" className="mb-2 block text-sm font-semibold">
                Username
              </label>

              <div className={field}>
                <UserRound size={20} className="text-[#5B7470]" />

                <input
                  id="username"
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="Enter your username"
                  autoComplete="username"
                  required
                  className="w-full bg-transparent px-3 py-4 outline-none placeholder:text-[#5B7470]/60"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-semibold">
                Password
              </label>

              <div className={field}>
                <LockKeyhole size={20} className="text-[#5B7470]" />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full bg-transparent px-3 py-4 outline-none placeholder:text-[#5B7470]/60"
                />

                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[#5B7470] hover:text-[#0A2623]"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#FFB020] py-4 font-bold text-[#0A2623] transition hover:bg-[#ffc14d] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A2623]"
            >
              {loading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  Logging in
                </>
              ) : (
                <>
                  Log in
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-[#5B7470]">
            Don't have an account?{" "}
            <Link
              to="/register"
              className="font-semibold text-[#0F4C45] underline-offset-4 hover:underline"
            >
              Create one
            </Link>
          </p>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#0A2623] px-6 py-10 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <Truck className="text-[#FFB020]" size={26} />
            <span className="text-xl font-bold" style={display}>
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

export default Login;
