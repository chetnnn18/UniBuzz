import { useState, useRef, useEffect } from "react";
import { Flame, ChevronDown } from "lucide-react";
import { feedTabs } from "../../data/mockData";

export default function FeedTabs({ active, onChange }) {
  const [sortOpen, setSortOpen] = useState(false);
  const [sort, setSort] = useState("Hot");
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setSortOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="flex items-center justify-between border-b border-line-800 mb-4">
      <div className="flex items-center gap-5 overflow-x-auto scrollbar-none">
        {feedTabs.map((tab) => (
          <button
            key={tab}
            onClick={() => onChange(tab)}
            className={`relative py-3 text-sm font-semibold whitespace-nowrap transition-colors ${
              active === tab ? "text-ink-0" : "text-muted-400 hover:text-ink-100"
            }`}
          >
            {tab}
            {active === tab && (
              <span className="absolute left-0 right-0 -bottom-px h-0.5 bg-brand-500 rounded-full" />
            )}
          </button>
        ))}
      </div>

      <div className="relative shrink-0" ref={ref}>
        <button
          onClick={() => setSortOpen((v) => !v)}
          className="flex items-center gap-1 text-sm text-muted-300 hover:text-ink-0 py-3 px-2"
        >
          <Flame size={14} className="text-brand-500" />
          {sort}
          <ChevronDown size={14} />
        </button>
        {sortOpen && (
          <div className="absolute right-0 top-full mt-1 w-32 bg-card-900 border border-line-700 rounded-lg shadow-soft py-1 z-20">
            {["Hot", "New", "Top"].map((s) => (
              <button
                key={s}
                onClick={() => {
                  setSort(s);
                  setSortOpen(false);
                }}
                className="w-full text-left px-3 py-1.5 text-sm text-muted-300 hover:text-ink-0 hover:bg-card-800"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
