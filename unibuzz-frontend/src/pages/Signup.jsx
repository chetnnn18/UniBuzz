import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Mail, Lock, Hash } from "lucide-react";
import Logo from "../components/common/Logo";
import Button from "../components/common/Button";
import { useAuth } from "../auth/useAuth";

const EMAIL_PATTERN = /^[A-Z0-9](?:[A-Z0-9.!#$%&'*+/=?^_`{|}~-]{0,62}[A-Z0-9])?@(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,63}$/i;
const isValidEmail = (value) => {
  const email = value.trim().toLowerCase();
  const localPart = email.split("@")[0];
  return email.length <= 254 && localPart?.length <= 64 && !localPart.includes("..") && EMAIL_PATTERN.test(email);
};
const isValidPassword = (value) => value.length >= 8 && /[^A-Za-z0-9\s]/.test(value);

export default function Signup() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({ name: "", username: "", email: "", collegeRegistrationNumber: "", password: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSuccess("");
    const email = form.email.trim().toLowerCase();
    if (!form.name.trim() || !form.username.trim() || !email || !form.collegeRegistrationNumber || !form.password) {
      setError("Please complete all required fields.");
      return;
    }
    if (!isValidEmail(email)) {
      setError("Enter a valid email address, such as name@example.com.");
      return;
    }
    if (!/^[a-zA-Z0-9_.]{3,20}$/.test(form.username.trim())) {
      setError("Username must be 3 to 20 characters and use only letters, numbers, dots or underscores.");
      return;
    }
    if (!/^[0-9]{8,}$/.test(form.collegeRegistrationNumber)) {
      setError("College registration number must contain at least 8 digits with no spaces or symbols.");
      return;
    }
    if (!isValidPassword(form.password)) {
      setError("Password must be at least 8 characters and include a special character, such as @ or #.");
      return;
    }
    setSubmitting(true);
    try {
      await register({
        ...form,
        name: form.name.trim(),
        username: form.username.trim().toLowerCase(),
        email,
      });
      setSuccess("Your account was created successfully. Opening UniBuzz…");
      await new Promise((resolve) => window.setTimeout(resolve, 650));
      navigate("/home", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-5 xs:p-6 bg-cover bg-center"
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(7,11,16,0.75), rgba(7,11,16,0.92)), url('/images/lpu-campus.jpg')",
      }}
    >
      <div className="bg-white rounded-2xl shadow-2xl p-8 sm:p-10 w-full max-w-md">
        <Logo className="mb-6" />
        <h2 className="text-2xl font-extrabold text-slate-900 mb-1.5">Create your account</h2>
        <p className="text-slate-500 mb-7 text-sm">
          Join <span className="text-brand-500 font-semibold">UniBuzz</span> and start connecting with your campus.
        </p>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          {success && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p>}
          <div>
            <label htmlFor="signup-name" className="block text-sm font-semibold text-slate-700 mb-1.5">Full Name</label>
            <div className="relative">
              <User size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="signup-name"
                type="text"
                required
                autoComplete="name"
                maxLength={60}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter your full name"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 focus:outline-none transition-all"
              />
            </div>
          </div>
          <div>
            <label htmlFor="signup-username" className="block text-sm font-semibold text-slate-700 mb-1.5">Username</label>
            <input
              id="signup-username"
              type="text"
              required
              autoComplete="username"
              minLength={3}
              maxLength={20}
              pattern="[a-zA-Z0-9_.]+"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="Choose a username"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 focus:outline-none transition-all"
            />
          </div>
          <div>
            <label htmlFor="signup-email" className="block text-sm font-semibold text-slate-700 mb-1.5">Email</label>
            <div className="relative">
              <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="signup-email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@university.edu"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 focus:outline-none transition-all"
              />
            </div>
          </div>
          <div>
            <label htmlFor="signup-registration-number" className="block text-sm font-semibold text-slate-700 mb-1.5">College Registration Number</label>
            <div className="relative">
              <Hash size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="signup-registration-number"
                type="text"
                inputMode="numeric"
                required
                pattern="[0-9]{8,}"
                value={form.collegeRegistrationNumber}
                onChange={(e) => setForm({ ...form, collegeRegistrationNumber: e.target.value })}
                placeholder="At least 8 digits"
                aria-describedby="signup-registration-help"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 focus:outline-none transition-all"
              />
            </div>
            <p id="signup-registration-help" className="mt-1.5 text-xs text-slate-500">Digits only. This format check does not verify LPU enrollment.</p>
          </div>
          <div>
            <label htmlFor="signup-password" className="block text-sm font-semibold text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="signup-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Create a password"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 focus:outline-none transition-all"
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-500">At least 8 characters and one special character, such as @, # or !.</p>
          </div>
          <Button type="submit" full size="lg" className="!rounded-xl" disabled={submitting}>
            {submitting ? "Creating account..." : "Sign Up"}
          </Button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-7">
          Already have an account?{" "}
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="text-brand-500 font-semibold hover:text-brand-600"
          >
            Log in
          </button>
        </p>
      </div>
    </div>
  );
}
