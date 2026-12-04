import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { EyeOff, Tag } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Button from "../components/common/Button";
import { api } from "../lib/api";

const postTypes = [
  "General",
  "Interview Experience",
  "OA Experience",
  "Company Review",
  "Placement Update",
  "Campus Update",
];

export default function AddPost() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedType = searchParams.get("type");
  const initialType = postTypes.includes(requestedType) ? requestedType : "Interview Experience";
  const [type, setType] = useState(initialType);
  const [anonymous, setAnonymous] = useState(searchParams.get("anonymous") === "true");
  const [form, setForm] = useState({
    title: "",
    company: "",
    role: "",
    description: "",
    tags: "",
  });
  const [published, setPublished] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api("/posts", { method: "POST", body: {
        company: form.company.trim(),
        title: form.title.trim(),
        content: form.description.trim(),
        role: form.role.trim(),
        postType: type,
        anonymous,
        tags: form.tags.split(/[\s,]+/).map((tag) => tag.replace(/^#/, "")).filter(Boolean),
      } });
      setPublished(true);
      navigate("/home", { replace: true });
    } catch (err) { setError(err.message); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Share with UniBuzz"
        subtitle="Your experience could help someone crack their dream company."
      />

      <div className="bg-card-900 border border-line-800 rounded-xl p-5">
        <div className="flex items-center gap-2 flex-wrap mb-5">
          {postTypes.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                type === t
                  ? "bg-brand-500/15 border-brand-500/50 text-brand-400"
                  : "bg-card-800 border-line-700 text-muted-300 hover:text-ink-0"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
          <div>
            <label className="block text-sm font-semibold text-ink-100 mb-1.5">Title</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. TCS Ninja Interview Experience 2024"
              className="w-full bg-card-800 border border-line-700 rounded-lg px-4 py-2.5 text-sm text-ink-0 placeholder:text-muted-400 focus:border-brand-500/60 focus:outline-none transition-colors"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-ink-100 mb-1.5">Company</label>
              <input
                required
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                placeholder="e.g. TCS"
                className="w-full bg-card-800 border border-line-700 rounded-lg px-4 py-2.5 text-sm text-ink-0 placeholder:text-muted-400 focus:border-brand-500/60 focus:outline-none transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-100 mb-1.5">Role</label>
              <input
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                placeholder="e.g. Ninja / SDE Intern"
                className="w-full bg-card-800 border border-line-700 rounded-lg px-4 py-2.5 text-sm text-ink-0 placeholder:text-muted-400 focus:border-brand-500/60 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink-100 mb-1.5">
              Experience / Description
            </label>
            <textarea
              required
              rows={6}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Share the rounds, questions, and tips that could help others..."
              className="w-full bg-card-800 border border-line-700 rounded-lg px-4 py-3 text-sm text-ink-0 placeholder:text-muted-400 focus:border-brand-500/60 focus:outline-none transition-colors resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink-100 mb-1.5">Tags</label>
            <div className="relative">
              <Tag size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-400" />
              <input
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="#TCS #Ninja #InterviewExperience"
                className="w-full bg-card-800 border border-line-700 rounded-lg pl-10 pr-4 py-2.5 text-sm text-ink-0 placeholder:text-muted-400 focus:border-brand-500/60 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAnonymous((v) => !v)}
            className={`w-full flex items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors ${
              anonymous
                ? "bg-brand-500/10 border-brand-500/40"
                : "bg-card-800 border-line-700"
            }`}
          >
            <EyeOff size={17} className={anonymous ? "text-brand-400" : "text-muted-400"} />
            <div className="flex-1">
              <p className="text-sm font-semibold text-ink-0">Post anonymously</p>
              <p className="text-xs text-muted-400">Your name won't be shown on this post</p>
            </div>
            <span
              className={`w-9 h-5 rounded-full relative transition-colors ${
                anonymous ? "bg-brand-500" : "bg-line-700"
              }`}
            >
              <span
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                  anonymous ? "translate-x-4" : "translate-x-0.5"
                }`}
              />
            </span>
          </button>

          <Button type="submit" full size="lg" disabled={submitting}>
            {submitting ? "Publishing..." : published ? "Published" : "Publish Post"}
          </Button>
        </form>
      </div>
    </div>
  );
}
