import { useState, useMemo } from "react";
import { Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import PageHeader from "../components/common/PageHeader";
import Button from "../components/common/Button";
import CommunityCard from "../components/community/CommunityCard";
import { communities } from "../data/mockData";

const categories = ["All", "Tech", "Careers", "Campus"];

export default function Communities() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  const filtered = useMemo(() => {
    return communities.filter((c) => {
      const matchesQuery = c.name.toLowerCase().includes(query.toLowerCase());
      const matchesCategory = category === "All" || c.category === category;
      return matchesQuery && matchesCategory;
    });
  }, [query, category]);

  return (
    <div>
      <PageHeader
        title="Join a Community"
        subtitle="Find your people — from placement prep to competitive programming."
        action={
          <Button variant="secondary" onClick={() => navigate("/communities/create")}>
            Create Community
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search communities..."
            className="w-full bg-card-900 border border-line-700 rounded-lg pl-10 pr-4 py-2.5 text-sm text-ink-0 placeholder:text-muted-400 focus:border-brand-500/60 focus:outline-none transition-colors"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border shrink-0 transition-colors ${
                category === c
                  ? "bg-brand-500/15 border-brand-500/50 text-brand-400"
                  : "bg-card-900 border-line-700 text-muted-300 hover:text-ink-0"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((c, i) => (
          <CommunityCard key={c.id} community={c} index={i} />
        ))}
      </div>
      {filtered.length === 0 && (
        <p className="text-center text-muted-400 py-16">No communities match your search.</p>
      )}
    </div>
  );
}
