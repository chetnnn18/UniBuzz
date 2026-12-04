import { useEffect, useState } from "react";
import { GraduationCap, Briefcase, Megaphone, CalendarDays, PlusCircle, Trash2 } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Button from "../components/common/Button";
import Modal from "../components/common/Modal";
import { api } from "../lib/api";
import { useAuth } from "../auth/useAuth";

const sections = [
  { key: "Placement", label: "Placement Updates", icon: GraduationCap },
  { key: "Hiring", label: "Hiring Updates", icon: Briefcase },
  { key: "Event", label: "Events", icon: CalendarDays },
  { key: "Campus", label: "Campus Updates", icon: Megaphone },
];

export default function LatestHappenings() {
  const { user } = useAuth();
  const canManage = ["moderator", "admin"].includes(user?.role);
  const [filter, setFilter] = useState("All");
  const [happenings, setHappenings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalError, setModalError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ title: "", company: "Campus", category: "Campus" });

  const loadHappenings = () => api("/happenings").then((result) => setHappenings(result.data));

  useEffect(() => {
    loadHappenings()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const createHappening = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setModalError("");
    if (!form.title.trim()) {
      setModalError("Title is required.");
      return;
    }
    setSubmitting(true);
    try {
      await api("/happenings", {
        method: "POST",
        body: { title: form.title.trim(), company: form.company.trim() || "Campus", category: form.category },
      });
      setForm({ title: "", company: "Campus", category: "Campus" });
      setModalOpen(false);
      await loadHappenings();
    } catch (err) { setModalError(err.message); }
    finally { setSubmitting(false); }
  };

  const deleteHappening = async (id) => {
    try {
      await api(`/happenings/${id}`, { method: "DELETE" });
      setHappenings((items) => items.filter((item) => item._id !== id));
    } catch (err) { setError(err.message); }
  };

  const grouped = sections.map((section) => ({
    ...section,
    items: happenings.filter((item) => item.category === section.key),
  }));

  return (
    <div>
      <PageHeader
        title="Latest Happenings"
        subtitle="Everything happening across campus, hiring drives and placements."
        action={canManage ? <Button icon={PlusCircle} onClick={() => { setModalError(""); setModalOpen(true); }}>Post Update</Button> : null}
      />
      <div className="flex items-center gap-2 mb-6 flex-wrap">
        {["All", "Placement", "Hiring", "Event", "Campus"].map((value) => (
          <button key={value} onClick={() => setFilter(value)} className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${filter === value ? "bg-brand-500/15 border-brand-500/50 text-brand-400" : "bg-card-800 border-line-700 text-muted-300 hover:text-ink-0"}`}>
            {value === "All" || value === "Campus" ? value : `${value}s`}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mb-4 text-sm text-red-400">{error}</p>}
      {loading ? <p className="py-10 text-center text-muted-400">Loading campus updates...</p> : (
        <div className="space-y-8">
          {grouped.filter((section) => filter === "All" || filter === section.key).map((section) => (
            <section key={section.key}>
              <div className="flex items-center gap-2 mb-3">
                <span className="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center text-brand-500"><section.icon size={16} /></span>
                <h2 className="font-bold text-ink-0">{section.label}</h2>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {section.items.map((item) => (
                  <article key={item._id} className="bg-card-900 border border-line-800 rounded-xl p-4 hover:border-line-700 transition-colors">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-card-800 border border-line-700 text-muted-300">{item.company}</span>
                        <span className="text-xs text-muted-400">{new Date(item.createdAt).toLocaleDateString()}</span>
                      </div>
                      {canManage && (
                        <button type="button" onClick={() => deleteHappening(item._id)} className="text-muted-400 hover:text-red-400" aria-label="Remove happening">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-ink-100 leading-snug">{item.title}</p>
                  </article>
                ))}
                {section.items.length === 0 && <p className="text-sm text-muted-400 col-span-2">No updates right now.</p>}
              </div>
            </section>
          ))}
        </div>
      )}
      <Modal open={modalOpen} onClose={() => { setModalOpen(false); setModalError(""); }} title="Post campus happening">
        <form onSubmit={createHappening} className="space-y-3">
          {modalError && <p role="alert" className="text-sm text-red-400">{modalError}</p>}
          <input required maxLength={200} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Update title" className="w-full bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0" />
          <div className="grid grid-cols-2 gap-3">
            <input value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} placeholder="Company or Campus" className="bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0" />
            <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0">
              {sections.map((section) => <option key={section.key} value={section.key}>{section.key}</option>)}
            </select>
          </div>
          <Button type="submit" full disabled={submitting}>{submitting ? "Posting..." : "Post Update"}</Button>
        </form>
      </Modal>
    </div>
  );
}
