import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Lock, Eye, EyeOff } from "lucide-react";
import Button from "../common/Button";
import { useAuth } from "../../auth/useAuth";

const SocialIcon = {
  Google: (
    <svg width="18" height="18" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.63h6.47a5.54 5.54 0 0 1-2.4 3.64v3h3.87c2.27-2.09 3.58-5.17 3.58-8.82Z"/>
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A11.998 11.998 0 0 0 12 24Z"/>
      <path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.28v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.1Z"/>
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.94 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.27 6.62l4 3.1C6.22 6.86 8.87 4.75 12 4.75Z"/>
    </svg>
  ),
  Microsoft: (
    <svg width="18" height="18" viewBox="0 0 23 23">
      <path fill="#f35325" d="M1 1h10v10H1z" />
      <path fill="#81bc06" d="M12 1h10v10H12z" />
      <path fill="#05a6f0" d="M1 12h10v10H1z" />
      <path fill="#ffba08" d="M12 12h10v10H12z" />
    </svg>
  ),
  Apple: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M16.365 1.43c0 1.14-.463 2.104-1.243 2.834-.848.788-2.236 1.395-3.354 1.31-.14-1.108.418-2.264 1.192-2.98.845-.796 2.302-1.36 3.405-1.164Zm4.09 15.958c-.395.916-.868 1.808-1.482 2.63-.833 1.114-1.7 2.216-3.08 2.24-1.34.023-1.78-.79-3.31-.79-1.532 0-2.02.767-3.29.813-1.334.046-2.35-1.208-3.185-2.315-1.71-2.27-3.02-6.42-1.264-9.223.87-1.39 2.42-2.27 4.1-2.293 1.31-.024 2.55.882 3.35.882.795 0 2.297-1.09 3.874-.93.66.028 2.512.267 3.702 2.01-.096.06-2.212 1.29-2.19 3.85.026 3.06 2.686 4.08 2.716 4.096-.023.07-.42 1.44-1.94 2.03Z"/>
    </svg>
  ),
};

export default function LoginForm() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    if (!form.identifier.trim() || !form.password) {
      setError("Enter your email or college registration number and password.");
      return;
    }
    setSubmitting(true);
    try {
      await login({ identifier: form.identifier.trim(), password: form.password });
      navigate("/home", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 mb-1.5">
        Welcome back! 👋
      </h2>
      <p className="text-slate-500 mb-7 text-sm">
        Log in to continue your <span className="text-brand-500 font-semibold">UniBuzz</span> journey.
      </p>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div>
          <label htmlFor="login-identifier" className="block text-sm font-semibold text-slate-700 mb-1.5">
            Email or College Registration Number
          </label>
          <div className="relative">
            <User size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="login-identifier"
              type="text"
              required
              autoComplete="username"
              value={form.identifier}
              onChange={(e) => setForm({ ...form, identifier: e.target.value })}
              placeholder="Enter your email or college registration number"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 focus:outline-none transition-all"
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-password" className="block text-sm font-semibold text-slate-700 mb-1.5">Password</label>
          <div className="relative">
            <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Enter your password"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-11 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 focus:outline-none transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setError("Password reset is not configured yet. You can change your password from Settings after signing in.")}
            className="text-sm font-semibold text-brand-500 hover:text-brand-600"
          >
            Forgot Password?
          </button>
        </div>

        <Button type="submit" full size="lg" className="!rounded-xl" disabled={submitting}>
          {submitting ? "Logging in..." : "Log In"}
        </Button>
      </form>

      <div className="flex items-center gap-3 my-6">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs text-slate-400 font-medium">or continue with</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <div className="grid grid-cols-3 gap-3">
        {Object.entries(SocialIcon).map(([name, icon]) => (
          <button
            key={name}
            type="button"
            onClick={() => setError(`${name} sign-in is not configured yet. Use your email or college registration number and password.`)}
            className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors"
          >
            {icon}
            <span className="hidden sm:inline">{name}</span>
          </button>
        ))}
      </div>

      <p className="text-center text-sm text-slate-500 mt-7">
        Don't have an account?{" "}
        <button
          type="button"
          onClick={() => navigate("/signup")}
          className="text-brand-500 font-semibold hover:text-brand-600"
        >
          Sign up
        </button>
      </p>
    </div>
  );
}
