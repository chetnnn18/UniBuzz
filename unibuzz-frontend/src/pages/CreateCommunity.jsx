import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Globe, Lock } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Button from "../components/common/Button";
import { api } from "../lib/api";

const categories = ["Tech", "Careers", "Campus", "Sports", "Arts", "Other"];

export default function CreateCommunity() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", description: "", category: "Tech" });
  const [privacy, setPrivacy] = useState("public");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api("/communities", { method: "POST", body: { ...form, privacy } });
      navigate("/communities/manage", { replace: true });
    } catch (err) { setError(err.message); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="max-w-xl">
      <PageHeader
        title="Create a Community"
        subtitle="Bring students together around a shared interest or goal."
      />

      <div className="bg-card-900 border border-line-800 rounded-xl p-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
          <div>
            <label className="block text-sm font-semibold text-ink-100 mb-1.5">
              Community Name
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Data Structures Study Group"
              className="w-full bg-card-800 border border-line-700 rounded-lg px-4 py-2.5 text-sm text-ink-0 placeholder:text-muted-400 focus:border-brand-500/60 focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink-100 mb-1.5">Description</label>
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What is this community about?"
              className="w-full bg-card-800 border border-line-700 rounded-lg px-4 py-3 text-sm text-ink-0 placeholder:text-muted-400 focus:border-brand-500/60 focus:outline-none transition-colors resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink-100 mb-1.5">Category</label>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, category: c })}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    form.category === c
                      ? "bg-brand-500/15 border-brand-500/50 text-brand-400"
                      : "bg-card-800 border-line-700 text-muted-300 hover:text-ink-0"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink-100 mb-2">Privacy</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPrivacy("public")}
                className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-left transition-colors ${
                  privacy === "public"
                    ? "bg-brand-500/10 border-brand-500/40"
                    : "bg-card-800 border-line-700"
                }`}
              >
                <Globe size={17} className={privacy === "public" ? "text-brand-400" : "text-muted-400"} />
                <div>
                  <p className="text-sm font-semibold text-ink-0">Public</p>
                  <p className="text-xs text-muted-400">Anyone can find and join</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setPrivacy("private")}
                className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-left transition-colors ${
                  privacy === "private"
                    ? "bg-brand-500/10 border-brand-500/40"
                    : "bg-card-800 border-line-700"
                }`}
              >
                <Lock size={17} className={privacy === "private" ? "text-brand-400" : "text-muted-400"} />
                <div>
                  <p className="text-sm font-semibold text-ink-0">Private</p>
                  <p className="text-xs text-muted-400">Moderators approve membership requests</p>
                </div>
              </button>
            </div>
          </div>

          <Button type="submit" full size="lg" disabled={submitting}>
            {submitting ? "Creating..." : "Create Community"}
          </Button>
        </form>
      </div>
    </div>
  );
}
