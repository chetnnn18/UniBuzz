import { MoreHorizontal, LayoutGrid } from "lucide-react";
import { companyFilters } from "../../data/mockData";

export default function CompanyFilter({ active, onChange }) {
  return (
    <div className="flex items-center gap-5 overflow-x-auto scrollbar-none pb-1 mb-4 -mx-1 px-1">
      {companyFilters.map((c) => {
        const isActive = active === c.id;
        return (
          <button
            key={c.id}
            onClick={() => onChange(c.id)}
            className="flex flex-col items-center gap-1.5 shrink-0 group"
          >
            <span
              className={`w-14 h-14 rounded-full flex items-center justify-center border-2 transition-all ${
                isActive
                  ? "border-brand-500 shadow-[0_0_0_3px_rgba(255,122,0,0.15)]"
                  : "border-line-700 group-hover:border-line-600"
              }`}
              style={{ backgroundColor: isActive ? "rgba(255,122,0,0.08)" : "#111923" }}
            >
              {c.id === "all" ? (
                <LayoutGrid size={20} className="text-brand-500" />
              ) : (
                <span
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white"
                  style={{ backgroundColor: c.color }}
                >
                  {c.name.slice(0, 1)}
                </span>
              )}
            </span>
            <span
              className={`text-xs font-medium whitespace-nowrap ${
                isActive ? "text-brand-400" : "text-muted-400"
              }`}
            >
              {c.name}
            </span>
          </button>
        );
      })}
      <button className="flex flex-col items-center gap-1.5 shrink-0 group">
        <span className="w-14 h-14 rounded-full flex items-center justify-center border-2 border-line-700 group-hover:border-line-600 bg-card-800">
          <MoreHorizontal size={20} className="text-muted-400" />
        </span>
        <span className="text-xs font-medium text-muted-400">More</span>
      </button>
    </div>
  );
}
