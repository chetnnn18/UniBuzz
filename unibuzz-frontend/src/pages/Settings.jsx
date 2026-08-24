import { useState } from "react";
import { User, Bell, Lock, Shield, Palette, ChevronRight } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Avatar from "../components/common/Avatar";
import Button from "../components/common/Button";
import { currentUser } from "../data/mockData";

const sections = [
  { id: "account", label: "Account", icon: User },
  { id: "profile", label: "Profile", icon: User },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "privacy", label: "Privacy", icon: Lock },
  { id: "security", label: "Security", icon: Shield },
  { id: "appearance", label: "Appearance", icon: Palette },
];

function Toggle({ defaultOn = false }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <button
      onClick={() => setOn((v) => !v)}
      className={`w-10 h-5.5 rounded-full relative transition-colors shrink-0 ${
        on ? "bg-brand-500" : "bg-line-700"
      }`}
      style={{ height: "22px" }}
    >
      <span
        className={`absolute top-0.5 w-[18px] h-[18px] rounded-full bg-white transition-transform ${
          on ? "translate-x-[20px]" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

export default function Settings() {
  const [active, setActive] = useState("account");

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your account, privacy and preferences." />

      <div className="grid lg:grid-cols-[220px_1fr] gap-5">
        <nav className="flex lg:flex-col gap-1 overflow-x-auto scrollbar-none">
          {sections.map((s) => (
            <button
              key={s.id}
              onClick={() => setActive(s.id)}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                active === s.id
                  ? "bg-brand-500/10 text-brand-400"
                  : "text-muted-300 hover:text-ink-0 hover:bg-card-800"
              }`}
            >
              <s.icon size={16} />
              {s.label}
            </button>
          ))}
        </nav>

        <div className="bg-card-900 border border-line-800 rounded-xl p-5">
          {active === "account" && (
            <div>
              <h3 className="font-bold text-ink-0 mb-4">Account</h3>
              <div className="flex items-center gap-4 mb-5">
                <Avatar src={currentUser.avatar} size={64} />
                <div>
                  <p className="font-semibold text-ink-0">{currentUser.name}</p>
                  <p className="text-sm text-muted-400">@{currentUser.username}</p>
                  <Button size="sm" variant="secondary" className="mt-2">
                    Change photo
                  </Button>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink-100 mb-1.5">Full Name</label>
                  <input
                    defaultValue={currentUser.name}
                    className="w-full bg-card-800 border border-line-700 rounded-lg px-4 py-2.5 text-sm text-ink-0 focus:border-brand-500/60 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink-100 mb-1.5">Campus</label>
                  <input
                    defaultValue={currentUser.campus}
                    className="w-full bg-card-800 border border-line-700 rounded-lg px-4 py-2.5 text-sm text-ink-0 focus:border-brand-500/60 focus:outline-none"
                  />
                </div>
              </div>
              <Button className="mt-5">Save Changes</Button>
            </div>
          )}

          {active === "profile" && (
            <div>
              <h3 className="font-bold text-ink-0 mb-4">Profile</h3>
              <div>
                <label className="block text-sm font-semibold text-ink-100 mb-1.5">Bio</label>
                <textarea
                  rows={4}
                  placeholder="Tell your campus a bit about yourself..."
                  className="w-full bg-card-800 border border-line-700 rounded-lg px-4 py-3 text-sm text-ink-0 placeholder:text-muted-400 focus:border-brand-500/60 focus:outline-none resize-none"
                />
              </div>
              <Button className="mt-4">Save Changes</Button>
            </div>
          )}

          {active === "notifications" && (
            <div>
              <h3 className="font-bold text-ink-0 mb-4">Notifications</h3>
              <div className="space-y-4">
                {[
                  ["New comments on your posts", true],
                  ["Direct messages", true],
                  ["Community activity", false],
                  ["Weekly digest email", true],
                ].map(([label, def]) => (
                  <div key={label} className="flex items-center justify-between">
                    <span className="text-sm text-ink-100">{label}</span>
                    <Toggle defaultOn={def} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {active === "privacy" && (
            <div>
              <h3 className="font-bold text-ink-0 mb-4">Privacy</h3>
              <div className="space-y-4">
                {[
                  ["Show my profile to other students", true],
                  ["Allow direct messages from anyone", false],
                  ["Show online status", true],
                ].map(([label, def]) => (
                  <div key={label} className="flex items-center justify-between">
                    <span className="text-sm text-ink-100">{label}</span>
                    <Toggle defaultOn={def} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {active === "security" && (
            <div>
              <h3 className="font-bold text-ink-0 mb-4">Security</h3>
              <button className="w-full flex items-center justify-between px-4 py-3 rounded-lg bg-card-800 border border-line-700 mb-3 hover:border-line-600 transition-colors">
                <span className="text-sm font-medium text-ink-100">Change password</span>
                <ChevronRight size={16} className="text-muted-400" />
              </button>
              <button className="w-full flex items-center justify-between px-4 py-3 rounded-lg bg-card-800 border border-line-700 hover:border-line-600 transition-colors">
                <span className="text-sm font-medium text-ink-100">Two-factor authentication</span>
                <ChevronRight size={16} className="text-muted-400" />
              </button>
            </div>
          )}

          {active === "appearance" && (
            <div>
              <h3 className="font-bold text-ink-0 mb-4">Appearance</h3>
              <p className="text-sm text-muted-400 mb-3">UniBuzz is optimized for dark mode.</p>
              <div className="flex gap-3">
                <div className="flex-1 rounded-lg border-2 border-brand-500 bg-bg-900 p-3 text-center">
                  <div className="h-12 rounded bg-card-800 mb-2" />
                  <span className="text-xs font-semibold text-ink-0">Dark (Active)</span>
                </div>
                <div className="flex-1 rounded-lg border border-line-700 bg-slate-100 p-3 text-center opacity-50">
                  <div className="h-12 rounded bg-white mb-2" />
                  <span className="text-xs font-semibold text-slate-700">Light (Soon)</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
