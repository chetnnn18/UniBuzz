import { NavLink, useNavigate } from "react-router-dom";
import {
  Home,
  PlusCircle,
  Megaphone,
  UsersRound,
  Users,
  Shield,
  ShoppingBag,
  Settings,
  Info,
  X,
} from "lucide-react";
import Logo from "../common/Logo";
import Button from "../common/Button";

const navItems = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/add-post", label: "Add Post", icon: PlusCircle },
  { to: "/happenings", label: "Latest Happenings", icon: Megaphone },
  { to: "/communities", label: "Join Community", icon: UsersRound },
  { to: "/communities/create", label: "Create Community", icon: Users },
  { to: "/communities/manage", label: "Manage Community", icon: Shield },
  { to: "/marketplace", label: "Marketplace", icon: ShoppingBag, badge: "New" },
];

const bottomItems = [
  { to: "/settings", label: "Settings", icon: Settings },
  { to: "/about", label: "About UniBuzz", icon: Info },
];

export default function Sidebar({ open, onClose }) {
  const navigate = useNavigate();

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors relative ${
      isActive
        ? "bg-brand-500/10 text-brand-400"
        : "text-muted-300 hover:text-ink-0 hover:bg-card-800"
    }`;

  const handleNav = () => {
    if (window.innerWidth < 1024) onClose?.();
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen z-50 lg:z-0 w-[270px] shrink-0 border-r border-line-800 bg-card-900 lg:bg-transparent flex flex-col transition-transform duration-300 ${
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-4">
          <Logo />
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg hover:bg-card-800 text-muted-400"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto scrollbar-thin px-3 space-y-1">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass} onClick={handleNav}>
              <item.icon size={18} strokeWidth={2} />
              <span className="flex-1">{item.label}</span>
              {item.badge && (
                <span className="text-[10px] font-bold bg-violet-500/20 text-violet-300 px-1.5 py-0.5 rounded-full">
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}

          <div className="h-px bg-line-800 my-3 mx-1" />

          {bottomItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass} onClick={handleNav}>
              <item.icon size={18} strokeWidth={2} />
              <span className="flex-1">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4">
          <div className="rounded-xl border border-line-700 bg-card-800 p-4 pt-5 overflow-hidden relative">
            <div
              className="absolute top-0 right-0 w-10 h-10 bg-gradient-to-br from-brand-400 to-brand-600 [clip-path:polygon(100%_0,0_0,100%_100%)]"
              aria-hidden="true"
            />
            <p className="font-bold text-ink-0 text-sm mb-1">Share. Learn. Grow.</p>
            <p className="text-xs text-muted-400 leading-relaxed mb-3">
              Your experience can help someone crack their dream company.
            </p>
            <Button
              full
              size="sm"
              icon={PlusCircle}
              onClick={() => {
                navigate("/add-post");
                handleNav();
              }}
            >
              Create Post
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
}
