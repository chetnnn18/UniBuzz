import { Flame, Megaphone, ShoppingBag } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "../../lib/api";

function Card({ children, className = "" }) {
  return (
    <div className={`bg-card-900 border border-line-800 rounded-xl p-4 ${className}`}>
      {children}
    </div>
  );
}

export default function RightSidebar() {
  const navigate = useNavigate();
  const [trending, setTrending] = useState([]);
  const [happenings, setHappenings] = useState([]);
  const [products, setProducts] = useState([]);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    api("/posts/trending").then((result) => setTrending(result.data)).catch((err) => setErrors((current) => ({ ...current, trending: err.message })));
    api("/happenings").then((result) => setHappenings(result.data)).catch((err) => setErrors((current) => ({ ...current, happenings: err.message })));
    api("/marketplace").then((result) => setProducts(result.data)).catch((err) => setErrors((current) => ({ ...current, products: err.message })));
  }, []);

  return (
    <aside className="hidden xl:flex flex-col gap-4 w-[320px] shrink-0">
      <Card>
        <div className="flex items-center gap-2 mb-3">
          <Flame size={17} className="text-brand-500" />
          <h3 className="font-bold text-sm text-ink-0">Trending This Week</h3>
        </div>
        <div className="space-y-3">
          {trending.map((t, i) => (
            <button
              key={t.id}
              onClick={() => navigate(`/posts/${t.id}`)}
              className="flex items-start gap-2.5 w-full text-left group"
            >
              <span className="text-muted-400 text-xs font-semibold w-4 pt-0.5">{i + 1}.</span>
              <div>
                <p className="text-sm text-ink-100 group-hover:text-brand-400 leading-snug font-medium transition-colors">
                  {t.title}
                </p>
                <p className="text-xs text-muted-400">{t.score} votes · {t.commentCount} comments</p>
              </div>
            </button>
          ))}
          {errors.trending && <p role="alert" className="text-xs text-red-400">{errors.trending}</p>}
        </div>
        <button
          onClick={() => navigate("/happenings")}
          className="text-xs font-semibold text-brand-500 hover:text-brand-400 mt-3"
        >
          View all
        </button>
      </Card>

      <Card>
        <div className="flex items-center gap-2 mb-3">
          <Megaphone size={17} className="text-brand-500" />
          <h3 className="font-bold text-sm text-ink-0">Latest Happenings</h3>
        </div>
        <div className="space-y-3.5">
          {happenings.slice(0, 3).map((h) => (
            <div key={h._id} className="flex items-start justify-between gap-2">
              <p className="text-sm text-ink-100 leading-snug">{h.title}</p>
              <span className="text-xs text-muted-400 shrink-0">{new Date(h.createdAt).toLocaleDateString()}</span>
            </div>
          ))}
          {errors.happenings && <p role="alert" className="text-xs text-red-400">{errors.happenings}</p>}
          {happenings.length === 0 && !errors.happenings && <p className="text-xs text-muted-400">No updates yet.</p>}
        </div>
        <button
          onClick={() => navigate("/happenings")}
          className="text-xs font-semibold text-brand-500 hover:text-brand-400 mt-3"
        >
          View all
        </button>
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <ShoppingBag size={17} className="text-brand-500" />
            <h3 className="font-bold text-sm text-ink-0">Marketplace</h3>
          </div>
          <button
            onClick={() => navigate("/marketplace")}
            className="text-xs font-semibold text-brand-500 hover:text-brand-400"
          >
            See all
          </button>
        </div>
        <div className="space-y-3">
          {products.slice(0, 2).map((p) => (
            <button
              key={p._id}
              onClick={() => navigate("/marketplace")}
              className="flex items-center gap-3 w-full text-left group"
            >
              <img
                src={p.image || "/images/lpu-campus.jpg"}
                alt={p.title}
                className="w-14 h-14 rounded-lg object-cover border border-line-700 shrink-0"
                loading="lazy"
                onError={(event) => { event.currentTarget.src = "/images/lpu-campus.jpg"; }}
              />
              <div className="min-w-0">
                <p className="text-sm text-ink-100 group-hover:text-brand-400 font-medium truncate transition-colors">
                  {p.title}
                </p>
                <p className="text-sm text-brand-400 font-bold">{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(p.price)}</p>
                <p className="text-xs text-muted-400 truncate">{p.campus}</p>
              </div>
            </button>
          ))}
          {errors.products && <p role="alert" className="text-xs text-red-400">{errors.products}</p>}
          {products.length === 0 && !errors.products && <p className="text-xs text-muted-400">No listings yet.</p>}
        </div>
      </Card>
    </aside>
  );
}
