import { useEffect, useState } from "react";
import { User, Bell, Lock, Shield, Palette } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Avatar from "../components/common/Avatar";
import Button from "../components/common/Button";
import { api, setAuthToken } from "../lib/api";
import { useAuth } from "../auth/useAuth";

const sections = [
  { id: "account", label: "Account", icon: User },
  { id: "profile", label: "Profile", icon: User },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "privacy", label: "Privacy", icon: Lock },
  { id: "security", label: "Security", icon: Shield },
  { id: "appearance", label: "Appearance", icon: Palette },
];

function Toggle({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={`w-10 rounded-full relative transition-colors shrink-0 ${checked ? "bg-brand-500" : "bg-line-700"}`} style={{ height: "22px" }}>
      <span className={`absolute top-0.5 w-[18px] h-[18px] rounded-full bg-white transition-transform ${checked ? "translate-x-[20px]" : "translate-x-0.5"}`} />
    </button>
  );
}

export default function Settings() {
  const { user, refreshUser } = useAuth();
  const [active, setActive] = useState("account");
  const [profile, setProfile] = useState({ name: "", campus: "", bio: "", avatar: "" });
  const [notifications, setNotifications] = useState({});
  const [privacy, setPrivacy] = useState({});
  const [password, setPassword] = useState({ currentPassword: "", newPassword: "" });
  const [collegeRegistrationNumber, setCollegeRegistrationNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!user) return;
    setProfile({ name: user.name || "", campus: user.campus || "", bio: user.bio || "", avatar: user.avatar || "" });
    setNotifications(user.notificationPrefs || {});
    setPrivacy(user.privacyPrefs || {});
  }, [user]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setError(""); setMessage("");
    if (!profile.name.trim()) {
      setError("Full name cannot be empty.");
      return;
    }
    setBusy(true);
    try {
      await api("/auth/me", { method: "PATCH", body: { ...profile, name: profile.name.trim(), campus: profile.campus.trim(), bio: profile.bio.trim(), avatar: profile.avatar.trim() } });
      await refreshUser();
      setMessage("Profile updated.");
    }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const savePreferences = async (values, group) => {
    setBusy(true); setError(""); setMessage("");
    try {
      const key = group;
      await api("/auth/me/preferences", { method: "PATCH", body: { [key]: values } });
      await refreshUser(); setMessage("Preferences updated.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const changePassword = async (event) => {
    event.preventDefault(); setError(""); setMessage("");
    if (!password.currentPassword || !password.newPassword) {
      setError("Enter your current password and a new password.");
      return;
    }
    if (password.newPassword.length < 8 || !/[^A-Za-z0-9\s]/.test(password.newPassword)) {
      setError("New password must be at least 8 characters and include a special character, such as @ or #.");
      return;
    }
    setBusy(true);
    try {
      const result = await api("/auth/me/password", { method: "PATCH", body: password });
      if (result.token) setAuthToken(result.token);
      setMessage(result.message); setPassword({ currentPassword: "", newPassword: "" });
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const saveCollegeRegistrationNumber = async (event) => {
    event.preventDefault();
    setError(""); setMessage("");
    if (!/^[0-9]{8,}$/.test(collegeRegistrationNumber)) {
      setError("College registration number must contain at least 8 digits with no spaces or symbols.");
      return;
    }
    setBusy(true);
    try {
      await api("/auth/me/college-registration-number", { method: "PATCH", body: { collegeRegistrationNumber } });
      await refreshUser();
      setCollegeRegistrationNumber("");
      setMessage("College registration number saved.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const togglePreference = (field, next, group) => {
    const update = group === "notificationPrefs" ? setNotifications : setPrivacy;
    const current = group === "notificationPrefs" ? notifications : privacy;
    const values = { ...current, [field]: next };
    update(values);
    savePreferences(values, group);
  };

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your account, privacy and preferences." />
      <div className="grid lg:grid-cols-[220px_1fr] gap-5">
        <nav className="flex lg:flex-col gap-1 overflow-x-auto scrollbar-none">
          {sections.map((section) => (
            <button key={section.id} onClick={() => { setActive(section.id); setError(""); setMessage(""); }} className={active === section.id ? "flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors bg-brand-500/10 text-brand-400" : "flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors text-muted-300 hover:text-ink-0 hover:bg-card-800"}>
              <section.icon size={16} />{section.label}
            </button>
          ))}
        </nav>
        <div className="bg-card-900 border border-line-800 rounded-xl p-5">
          {error && <p role="alert" className="mb-4 text-sm text-red-400">{error}</p>}{message && <p role="status" className="mb-4 text-sm text-emerald-400">{message}</p>}
          {(active === "account" || active === "profile") && <form onSubmit={saveProfile}>
            <h3 className="font-bold text-ink-0 mb-4">{active === "account" ? "Account" : "Profile"}</h3>
            {active === "account" && <div className="flex items-center gap-4 mb-5"><Avatar src={profile.avatar} size={64} /><div><p className="font-semibold text-ink-0">{user?.name}</p><p className="text-sm text-muted-400">@{user?.username}</p></div></div>}
            {active === "account" ? <div className="grid sm:grid-cols-2 gap-4"><label className="block text-sm font-semibold text-ink-100">Full Name<input required maxLength={60} value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} className="mt-1.5 w-full bg-card-800 border border-line-700 rounded-lg px-4 py-2.5 text-sm text-ink-0" /></label><label className="block text-sm font-semibold text-ink-100">Campus<input value={profile.campus} onChange={(event) => setProfile({ ...profile, campus: event.target.value })} className="mt-1.5 w-full bg-card-800 border border-line-700 rounded-lg px-4 py-2.5 text-sm text-ink-0" /></label><label className="block text-sm font-semibold text-ink-100 sm:col-span-2">Avatar URL<input type="url" value={profile.avatar} onChange={(event) => setProfile({ ...profile, avatar: event.target.value })} className="mt-1.5 w-full bg-card-800 border border-line-700 rounded-lg px-4 py-2.5 text-sm text-ink-0" /></label></div> : <label className="block text-sm font-semibold text-ink-100">Bio<textarea maxLength={300} rows={4} value={profile.bio} onChange={(event) => setProfile({ ...profile, bio: event.target.value })} placeholder="Tell your campus a bit about yourself..." className="mt-1.5 w-full bg-card-800 border border-line-700 rounded-lg px-4 py-3 text-sm text-ink-0 resize-none" /></label>}
            <Button type="submit" className="mt-5" disabled={busy}>{busy ? "Saving..." : "Save Changes"}</Button>
          </form>}
          {active === "account" && !user?.collegeRegistrationNumber && <form onSubmit={saveCollegeRegistrationNumber} className="mt-6 border-t border-line-800 pt-5">
            <h3 className="font-bold text-ink-0 mb-1">Complete your registration details</h3>
            <p className="text-sm text-muted-400 mb-3">This field was added after some accounts may have been created. Enter it once to complete your account. The number format is checked, but LPU enrollment is not verified.</p>
            <label htmlFor="settings-registration-number" className="block text-sm font-semibold text-ink-100">College Registration Number</label>
            <input id="settings-registration-number" type="text" inputMode="numeric" required pattern="[0-9]{8,}" value={collegeRegistrationNumber} onChange={(event) => setCollegeRegistrationNumber(event.target.value)} placeholder="At least 8 digits" className="mt-1.5 w-full sm:max-w-md bg-card-800 border border-line-700 rounded-lg px-4 py-2.5 text-sm text-ink-0" />
            <Button type="submit" className="mt-4" disabled={busy}>{busy ? "Saving..." : "Save registration number"}</Button>
          </form>}
          {active === "account" && user?.collegeRegistrationNumber && <p className="mt-6 border-t border-line-800 pt-5 text-sm text-muted-300">College Registration Number: <span className="font-semibold text-ink-0">{user.collegeRegistrationNumber}</span></p>}
          {active === "notifications" && <div><h3 className="font-bold text-ink-0 mb-4">Notifications</h3><div className="space-y-4">{[["comments", "New comments on your posts"], ["dms", "Direct messages"], ["communityActivity", "Community activity"], ["weeklyDigest", "Weekly digest email"]].map(([key, label]) => <div key={key} className="flex items-center justify-between"><span className="text-sm text-ink-100">{label}</span><Toggle label={label} checked={Boolean(notifications[key])} onChange={(value) => togglePreference(key, value, "notificationPrefs")} /></div>)}</div></div>}
          {active === "privacy" && <div><h3 className="font-bold text-ink-0 mb-4">Privacy</h3><div className="space-y-4">{[["showProfile", "Show my profile to other students"], ["allowDmsFromAnyone", "Allow direct messages from anyone"], ["showOnlineStatus", "Show online status"]].map(([key, label]) => <div key={key} className="flex items-center justify-between"><span className="text-sm text-ink-100">{label}</span><Toggle label={label} checked={Boolean(privacy[key])} onChange={(value) => togglePreference(key, value, "privacyPrefs")} /></div>)}</div></div>}
          {active === "security" && <form onSubmit={changePassword} noValidate><h3 className="font-bold text-ink-0 mb-4">Security</h3><div className="space-y-3"><input type="password" required autoComplete="current-password" value={password.currentPassword} onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })} placeholder="Current password" className="w-full bg-card-800 border border-line-700 rounded-lg px-4 py-2.5 text-sm text-ink-0" /><label className="block text-sm font-semibold text-ink-100">New password<input type="password" required minLength={8} autoComplete="new-password" value={password.newPassword} onChange={(event) => setPassword({ ...password, newPassword: event.target.value })} placeholder="New password" aria-describedby="settings-password-help" className="mt-1.5 w-full bg-card-800 border border-line-700 rounded-lg px-4 py-2.5 text-sm text-ink-0" /></label><p id="settings-password-help" className="text-xs text-muted-400">At least 8 characters and one special character, such as @, # or !.</p></div><Button type="submit" className="mt-4" disabled={busy}>{busy ? "Updating..." : "Change password"}</Button></form>}
          {active === "appearance" && <div><h3 className="font-bold text-ink-0 mb-4">Appearance</h3><p className="text-sm text-muted-400 mb-3">UniBuzz is optimized for dark mode.</p><div className="flex gap-3"><div className="flex-1 rounded-lg border-2 border-brand-500 bg-bg-900 p-3 text-center"><div className="h-12 rounded bg-card-800 mb-2" /><span className="text-xs font-semibold text-ink-0">Dark (Active)</span></div><div className="flex-1 rounded-lg border border-line-700 bg-slate-100 p-3 text-center opacity-50"><div className="h-12 rounded bg-white mb-2" /><span className="text-xs font-semibold text-slate-700">Light (Soon)</span></div></div></div>}
        </div>
      </div>
    </div>
  );
}
