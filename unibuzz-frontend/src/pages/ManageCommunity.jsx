import { useNavigate } from "react-router-dom";
import { Pencil, UsersRound, Shield, Trash2, Users } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Button from "../components/common/Button";
import { myCommunities } from "../data/mockData";

const iconColors = ["#FF7A00", "#3B82F6", "#22C55E"];

export default function ManageCommunity() {
  const navigate = useNavigate();

  return (
    <div>
      <PageHeader
        title="Manage Community"
        subtitle="Communities you own or moderate."
        action={
          <Button variant="secondary" onClick={() => navigate("/communities/create")}>
            New Community
          </Button>
        }
      />

      <div className="space-y-3">
        {myCommunities.map((c, i) => (
          <div
            key={c.id}
            className="bg-card-900 border border-line-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-4"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <span
                className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 font-bold text-lg"
                style={{
                  backgroundColor: `${iconColors[i % iconColors.length]}25`,
                  color: iconColors[i % iconColors.length],
                }}
              >
                {c.name.slice(0, 1)}
              </span>
              <div className="min-w-0">
                <h3 className="font-bold text-ink-0 truncate">{c.name}</h3>
                <span className="flex items-center gap-1 text-xs text-muted-400">
                  <Users size={12} />
                  {c.members} members · {c.category}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-muted-300 bg-card-800 border border-line-700 hover:text-ink-0 transition-colors">
                <Pencil size={13} /> Edit
              </button>
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-muted-300 bg-card-800 border border-line-700 hover:text-ink-0 transition-colors">
                <UsersRound size={13} /> Members
              </button>
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-muted-300 bg-card-800 border border-line-700 hover:text-ink-0 transition-colors">
                <Shield size={13} /> Moderation
              </button>
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-400 bg-red-500/10 border border-red-500/30 hover:bg-red-500/20 transition-colors">
                <Trash2 size={13} /> Delete
              </button>
            </div>
          </div>
        ))}

        {myCommunities.length === 0 && (
          <div className="text-center py-16 text-muted-400">
            <p className="font-semibold text-ink-100 mb-1">No communities yet</p>
            <p className="text-sm mb-4">Create one to start building your own space.</p>
            <Button onClick={() => navigate("/communities/create")}>Create Community</Button>
          </div>
        )}
      </div>
    </div>
  );
}
