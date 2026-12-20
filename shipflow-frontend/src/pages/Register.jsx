import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Truck,
  UserRound,
  Mail,
  LockKeyhole,
  Phone,
  ArrowRight,
  Eye,
  EyeOff,
  Menu,
  X,
  Loader2,
  MapPin,
  Package,
  CheckCircle2,
} from "lucide-react";

import api from "../services/api";

/*
  Palette (same as Home and Login)
  ink #0A2623 | pine #0F4C45 | mist #EDF2EF | amber #FFB020 | muted #5B7470
*/
const display = { fontFamily: "'Bricolage Grotesque', 'Segoe UI', sans-serif" };

const STEPS = [
  { label: "Create your account", icon: UserRound },
  { label: "Create a shipment", icon: Package },
  { label: "Follow every stop", icon: MapPin },
  { label: "Receive delivery", icon: CheckCircle2 },
];

function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    phone_number: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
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
    setSuccess("");

    if (formData.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("accounts/register/", formData);

      setSuccess(response.data.message);

      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (err) {
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else if (err.response?.data?.username) {
        setError("Username already exists.");
      } else if (err.response?.data?.email) {
        setError("Email already exists.");
      } else {
        setError("Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const field =
    "flex items-center rounded-xl border border-[#0A2623]/15 bg-white px-4 focus-within:border-[#0F4C45] focus-within:ring-2 focus-within:ring-[#0F4C45]/20";
  const input =
    "w-full bg-transparent px-3 py-4 outline-none placeholder:text-[#5B7470]/60";
  const label = "mb-2 block text-sm font-semibold";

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
            <span className="text-2xl font-bold tracking-tight" style={display}>
              ShipFlow
            </span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            <Link to="/" className="font-medium text-[#5B7470] hover:text-[#0A2623]">Home</Link>
            <Link to="/#services" className="font-medium text-[#5B7470] hover:text-[#0A2623]">Services</Link>
            <Link to="/#about" className="font-medium text-[#5B7470] hover:text-[#0A2623]">About</Link>
            <Link to="/login" className="font-medium text-[#5B7470] hover:text-[#0A2623]">Log in</Link>
            <Link
              to="/register"
              className="rounded-full bg-[#0A2623] px-5 py-2.5 font-semibold text-white hover:bg-[#0F4C45]"
            >
              Create account
            </Link>
          </nav>

          <button className="md:hidden" aria-label="Toggle menu" onClick={() => setMobileMenu(!mobileMenu)}>
            {mobileMenu ? <X /> : <Menu />}
          </button>
        </div>

        {mobileMenu && (
          <div className="flex flex-col gap-4 border-t border-[#0A2623]/10 px-6 py-5 md:hidden">
            <Link to="/">Home</Link>
            <Link to="/#services">Services</Link>
            <Link to="/#about">About</Link>
            <Link to="/login">Log in</Link>
          </div>
        )}
      </header>

      {/* Main */}
      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-14 px-6 pb-24 pt-10 md:grid-cols-[1.1fr_0.9fr] md:pt-16">
        {/* Left */}
        <section>
          <h1
            className="text-5xl font-extrabold leading-[1.02] tracking-tight md:text-7xl"
            style={display}
          >
            Start shipping with a free account.
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-8 text-[#5B7470]">
            Create your ShipFlow account to manage shipments, track deliveries
            and get updates along the way.
          </p>

          <div className="mt-10 hidden max-w-md overflow-hidden rounded-3xl bg-[#0A2623] p-8 text-white shadow-[0_30px_60px_rgba(10,38,35,0.25)] md:block">
            <p className="text-sm text-white/60">How it works</p>
            <p className="mt-1 text-2xl font-bold" style={display}>
              Four simple steps
            </p>
            <ol className="mt-6 space-y-5 border-l-2 border-white/15 pl-8">
              {STEPS.map(({ label: text, icon: Icon }, i) => (
                <li key={text} className="relative flex items-center gap-3">
                  <span
                    className={`absolute -left-[3.15rem] flex h-8 w-8 items-center justify-center rounded-full ${
                      i === 0 ? "bg-[#FFB020] text-[#0A2623]" : "bg-white/10 text-white/70"
                    }`}
                  >
                    <Icon size={16} />
                  </span>
                  <span className={i === 0 ? "font-semibold" : "text-white/70"}>{text}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Form card */}
        <section className="w-full max-w-md justify-self-center rounded-3xl bg-white p-8 shadow-[0_20px_50px_rgba(10,38,35,0.1)] md:justify-self-end md:p-10">
          <h2 className="text-3xl font-extrabold tracking-tight" style={display}>
            Create account
          </h2>
          <p className="mt-3 text-[#5B7470]">Enter your details to get started.</p>

          {error && (
            <div role="alert" className="mt-5 rounded-lg bg-red-50 p-4 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div role="status" className="mt-5 rounded-lg bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="username" className={label}>Username</label>
              <div className={field}>
                <UserRound size={20} className="text-[#5B7470]" />
                <input
                  id="username"
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="Enter username"
                  autoComplete="username"
                  required
                  className={input}
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className={label}>Email address</label>
              <div className={field}>
                <Mail size={20} className="text-[#5B7470]" />
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="example@gmail.com"
                  autoComplete="email"
                  required
                  className={input}
                />
              </div>
            </div>

            <div>
              <label htmlFor="phone_number" className={label}>Phone number</label>
              <div className={field}>
                <Phone size={20} className="text-[#5B7470]" />
                <input
                  id="phone_number"
                  type="tel"
                  name="phone_number"
                  value={formData.phone_number}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                  autoComplete="tel"
                  className={input}
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className={label}>Password</label>
              <div className={field}>
                <LockKeyhole size={20} className="text-[#5B7470]" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  className={input}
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
                  Creating account
                </>
              ) : (
                <>
                  Create account
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-[#5B7470]">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-[#0F4C45] underline-offset-4 hover:underline">
              Log in
            </Link>
          </p>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#0A2623] px-6 py-10 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <Truck className="text-[#FFB020]" size={26} />
            <span className="text-xl font-bold" style={display}>ShipFlow</span>
          </div>
          <p className="text-sm text-white/55">
            © {new Date().getFullYear()} ShipFlow. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default Register;