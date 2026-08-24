import { useState } from "react";
import { Users } from "lucide-react";
import Button from "../common/Button";

const iconColors = ["#FF7A00", "#3B82F6", "#22C55E", "#A855F7", "#EC4899", "#EAB308"];

export default function CommunityCard({ community, index = 0 }) {
  const [joined, setJoined] = useState(community.joined);
  const color = iconColors[index % iconColors.length];

  return (
    <div className="bg-card-900 border border-line-800 rounded-xl p-4 flex flex-col hover:border-line-700 transition-colors">
      <div className="flex items-start gap-3 mb-3">
        <span
          className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 font-bold text-white text-lg"
          style={{ backgroundColor: `${color}25`, color }}
        >
          {community.name.slice(0, 1)}
        </span>
        <div className="min-w-0">
          <h3 className="font-bold text-ink-0 text-sm truncate">{community.name}</h3>
          <span className="flex items-center gap-1 text-xs text-muted-400">
            <Users size={12} />
            {community.members} members
          </span>
        </div>
      </div>
      <p className="text-sm text-muted-300 leading-relaxed mb-4 flex-1">
        {community.description}
      </p>
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-card-800 text-muted-300 border border-line-700">
          {community.category}
        </span>
        <Button
          size="sm"
          variant={joined ? "secondary" : "primary"}
          onClick={() => setJoined((v) => !v)}
        >
          {joined ? "Joined" : "Join"}
        </Button>
      </div>
    </div>
  );
}
