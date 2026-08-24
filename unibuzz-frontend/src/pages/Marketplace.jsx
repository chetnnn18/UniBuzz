import { useState, useMemo } from "react";
import { Search, PlusCircle } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Button from "../components/common/Button";
import ProductCard from "../components/marketplace/ProductCard";
import { marketplaceProducts } from "../data/mockData";

const categories = ["All", "Electronics", "Books", "Furniture", "Cycles", "Accessories", "Other"];

export default function Marketplace() {
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    return marketplaceProducts.filter((p) => {
      const matchesCategory = category === "All" || p.category === category;
      const matchesQuery = p.title.toLowerCase().includes(query.toLowerCase());
      return matchesCategory && matchesQuery;
    });
  }, [category, query]);

  return (
    <div>
      <PageHeader
        title="Marketplace"
        subtitle="Buy and sell campus-related items with fellow students."
        action={
          <Button icon={PlusCircle} className="hidden sm:inline-flex">
            Sell Item
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search marketplace..."
            className="w-full bg-card-900 border border-line-700 rounded-lg pl-10 pr-4 py-2.5 text-sm text-ink-0 placeholder:text-muted-400 focus:border-brand-500/60 focus:outline-none transition-colors"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 mb-6 overflow-x-auto scrollbar-none">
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

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
      {filtered.length === 0 && (
        <p className="text-center text-muted-400 py-16">No items match your search.</p>
      )}
    </div>
  );
}
