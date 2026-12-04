import { useNavigate } from "react-router-dom";
import { AlignLeft, Building2, Briefcase, ClipboardList, MessageSquare, EyeOff } from "lucide-react";
import Avatar from "../common/Avatar";
import Button from "../common/Button";
import { useAuth } from "../../auth/useAuth";

const chips = [
  { label: "Text", icon: AlignLeft, to: "/add-post" },
  { label: "Company", icon: Building2, to: "/add-post?type=Company+Review" },
  { label: "Role", icon: Briefcase, to: "/add-post?type=Placement+Update" },
  { label: "OA", icon: ClipboardList, to: "/add-post?type=OA+Experience" },
  { label: "Interview", icon: MessageSquare, to: "/add-post?type=Interview+Experience" },
  { label: "Anonymous", icon: EyeOff, to: "/add-post?anonymous=true" },
];

export default function PostComposer() {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div className="bg-card-900 border border-line-800 rounded-xl p-4 mb-5">
      <div className="flex items-center gap-3">
        <Avatar src={user?.avatar} size={40} />
        <button
          onClick={() => navigate("/add-post")}
          className="flex-1 text-left bg-card-800 hover:bg-card-750 border border-line-700 rounded-full px-4 py-2.5 text-sm text-muted-400 transition-colors"
        >
          Share your interview experience, OA, or any insights...
        </button>
      </div>

      <div className="flex items-center justify-between mt-3.5 flex-wrap gap-2">
        <div className="flex items-center gap-1 flex-wrap">
          {chips.map((chip) => (
            <button
              key={chip.label}
              onClick={() => navigate(chip.to)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-muted-400 hover:text-ink-100 hover:bg-card-800 transition-colors"
            >
              <chip.icon size={14} />
              {chip.label}
            </button>
          ))}
        </div>
        <Button size="sm" onClick={() => navigate("/add-post")}>
          Post
        </Button>
      </div>
    </div>
  );
}
