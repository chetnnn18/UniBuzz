import { useState, useMemo } from "react";
import { GraduationCap, Briefcase, Megaphone, CalendarDays } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import { happenings } from "../data/mockData";

const sections = [
  { key: "Placement", label: "Placement Updates", icon: GraduationCap },
  { key: "Hiring", label: "Hiring Updates", icon: Briefcase },
  { key: "Event", label: "Events", icon: CalendarDays },
];

export default function LatestHappenings() {
  const [filter, setFilter] = useState("All");

  const grouped = useMemo(() => {
    return sections.map((s) => ({
      ...s,
      items: happenings.filter((h) => h.category === s.key),
    }));
  }, []);

  return (
    <div>
      <PageHeader
        title="Latest Happenings"
        subtitle="Everything happening across campus, hiring drives and placements."
      />

      <div className="flex items-center gap-2 mb-6 flex-wrap">
        {["All", "Placement", "Hiring", "Event"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              filter === f
                ? "bg-brand-500/15 border-brand-500/50 text-brand-400"
                : "bg-card-800 border-line-700 text-muted-300 hover:text-ink-0"
            }`}
          >
            {f === "All" ? "All" : `${f}s`}
          </button>
        ))}
      </div>

      <div className="space-y-8">
        {grouped
          .filter((s) => filter === "All" || filter === s.key)
          .map((section) => (
            <div key={section.key}>
              <div className="flex items-center gap-2 mb-3">
                <span className="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center text-brand-500">
                  <section.icon size={16} />
                </span>
                <h2 className="font-bold text-ink-0">{section.label}</h2>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {section.items.map((item) => (
                  <div
                    key={item.id}
                    className="bg-card-900 border border-line-800 rounded-xl p-4 hover:border-line-700 transition-colors"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-card-800 border border-line-700 text-muted-300">
                        {item.company}
                      </span>
                      <span className="text-xs text-muted-400">{item.time}</span>
                    </div>
                    <p className="text-sm font-semibold text-ink-100 leading-snug">
                      {item.title}
                    </p>
                  </div>
                ))}
                {section.items.length === 0 && (
                  <p className="text-sm text-muted-400 col-span-2">No updates right now.</p>
                )}
              </div>
            </div>
          ))}

        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center text-brand-500">
              <Megaphone size={16} />
            </span>
            <h2 className="font-bold text-ink-0">Campus Updates</h2>
          </div>
          <div className="bg-card-900 border border-line-800 rounded-xl p-4 text-sm text-muted-300 leading-relaxed">
            Annual Tech Fest "Ignite 2024" registrations are open — workshops,
            hackathons and guest talks from industry professionals across the week.
          </div>
        </div>
      </div>
    </div>
  );
}
