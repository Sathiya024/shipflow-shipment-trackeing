
import { useEffect, useState } from "react";
import {
  UserRound,
  Mail,
  Phone,
  MapPin,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Save,
} from "lucide-react";

import api from "../services/api";
import DashboardLayout from "../components/DashboardLayout";
import { display } from "../styles";

function Profile() {
  const [formData, setFormData] = useState({
    username: "",
    first_name: "",
    last_name: "",
    email: "",
    phone_number: "",
    address: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Safely read saved user data
  const getSavedUser = () => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  };

  // Update form fields
  const updateFormData = (data) => {
    setFormData({
      username: data.username || "",
      first_name: data.first_name || "",
      last_name: data.last_name || "",
      email: data.email || "",
      phone_number: data.phone_number || "",
      address: data.address || "",
    });
  };

  // Load profile from backend
  useEffect(() => {
    const loadProfile = async () => {
      try {
        setError("");

        const response = await api.get("accounts/profile/");

        updateFormData(response.data);

        // Keep local user information synchronized
        const savedUser = getSavedUser();

        localStorage.setItem(
          "user",
          JSON.stringify({
            ...savedUser,
            ...response.data,
          })
        );
      } catch (err) {
        const savedUser = getSavedUser();

        updateFormData(savedUser);

        if (err.response?.status === 401) {
          setError("Your session has expired. Please log in again.");
        } else {
          setError(
            err.response?.data?.detail ||
            err.response?.data?.error ||
            "Could not load your profile from the server."
          );
        }
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  // Update profile
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.username.trim() || !formData.email.trim()) {
      setError("Username and email are required.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        username: formData.username.trim(),
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        email: formData.email.trim(),
        phone_number: formData.phone_number.trim(),
        address: formData.address.trim(),
      };

      const response = await api.patch(
        "accounts/profile/",
        payload
      );

      // Backend returns { message, profile }
      const updatedProfile = response.data.profile;

      if (updatedProfile) {
        updateFormData(updatedProfile);

        // Update saved user data for sidebar/dashboard
        const savedUser = getSavedUser();

        localStorage.setItem(
          "user",
          JSON.stringify({
            ...savedUser,
            ...updatedProfile,
          })
        );
      }

      setSuccess(
        response.data.message || "Your profile has been updated successfully."
      );
    } catch (err) {
      const data = err.response?.data;

      if (data?.username) {
        setError("That username is already taken.");
      } else if (data?.email) {
        setError("That email is already in use.");
      } else if (data?.error) {
        setError(data.error);
      } else if (data?.detail) {
        setError(data.detail);
      } else {
        setError("Could not save your changes. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  // Styling
  const field =
    "flex items-center rounded-xl border border-[#0A2623]/15 bg-white px-4 transition focus-within:border-[#0F4C45] focus-within:ring-2 focus-within:ring-[#0F4C45]/20";

  const input =
    "w-full bg-transparent px-3 py-4 text-[#0A2623] outline-none placeholder:text-[#5B7470]/60";

  const label = "mb-2 block text-sm font-semibold text-[#0A2623]";

  const renderInput = (
    name,
    labelText,
    Icon,
    type = "text",
    placeholder = ""
  ) => (
    <div>
      <label htmlFor={name} className={label}>
        {labelText}
      </label>

      <div className={field}>
        <Icon size={20} className="shrink-0 text-[#5B7470]" />

        <input
          id={name}
          name={name}
          type={type}
          value={formData[name]}
          onChange={handleChange}
          placeholder={placeholder}
          className={input}
          autoComplete={
            name === "first_name"
              ? "given-name"
              : name === "last_name"
              ? "family-name"
              : name === "username"
              ? "username"
              : name === "email"
              ? "email"
              : name === "phone_number"
              ? "tel"
              : "off"
          }
          required={name === "username" || name === "email"}
        />
      </div>
    </div>
  );

  return (
    <DashboardLayout>
      <div>
        <h1
          className="text-4xl font-extrabold tracking-tight md:text-5xl"
          style={display}
        >
          Profile
        </h1>

        <p className="mt-3 text-[#5B7470]">
          Manage your account information and personal details.
        </p>
      </div>

      <div className="mt-10 max-w-2xl overflow-hidden rounded-3xl bg-white shadow-[0_20px_50px_rgba(10,38,35,0.1)]">

        {/* Profile Header */}
        <div className="border-b border-[#0A2623]/10 bg-[#EDF2EF] px-8 py-7 md:px-10">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0F4C45] text-white">
              <UserRound size={30} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-[#0A2623]">
                Personal Information
              </h2>

              <p className="mt-1 text-sm text-[#5B7470]">
                Update your ShipFlow account details.
              </p>
            </div>
          </div>
        </div>

        {/* Profile Form */}
        <div className="p-8 md:p-10">

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-[#5B7470]">
              <Loader2 className="animate-spin" size={22} />
              Loading profile...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">

              {/* Error Message */}
              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-sm font-medium text-red-700"
                >
                  <AlertCircle size={19} className="shrink-0" />
                  {error}
                </div>
              )}

              {/* Success Message */}
              {success && (
                <div
                  role="status"
                  className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
                >
                  <CheckCircle2 size={19} className="shrink-0" />
                  {success}
                </div>
              )}

              {/* Username */}
              {renderInput(
                "username",
                "Username",
                UserRound,
                "text",
                "Enter username"
              )}

              {/* First and Last Name */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {renderInput(
                  "first_name",
                  "First Name",
                  UserRound,
                  "text",
                  "Enter first name"
                )}

                {renderInput(
                  "last_name",
                  "Last Name",
                  UserRound,
                  "text",
                  "Enter last name"
                )}
              </div>

              {/* Email */}
              {renderInput(
                "email",
                "Email Address",
                Mail,
                "email",
                "Enter email address"
              )}

              {/* Phone */}
              {renderInput(
                "phone_number",
                "Phone Number",
                Phone,
                "tel",
                "Enter phone number"
              )}

              {/* Address */}
              <div>
                <label htmlFor="address" className={label}>
                  Address
                </label>

                <div className={`${field} items-start`}>
                  <MapPin
                    size={20}
                    className="mt-4 shrink-0 text-[#5B7470]"
                  />

                  <textarea
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="Enter your address"
                    rows={3}
                    className="w-full resize-none bg-transparent px-3 py-4 text-[#0A2623] outline-none placeholder:text-[#5B7470]/60"
                  />
                </div>
              </div>

              {/* Save Button */}
              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#FFB020] py-4 font-bold text-[#0A2623] transition hover:bg-[#ffc14d] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A2623]"
              >
                {saving ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    Saving Changes...
                  </>
                ) : (
                  <>
                    <Save size={20} />
                    Save Changes
                  </>
                )}
              </button>

            </form>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export default Profile;
