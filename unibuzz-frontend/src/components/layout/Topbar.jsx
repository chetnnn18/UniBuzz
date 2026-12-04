import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, MessageCircle, Mail, Bell, ChevronDown, Menu, LogOut, User, Settings } from "lucide-react";
import Avatar from "../common/Avatar";
import { useAuth } from "../../auth/useAuth";

export default function Topbar({ onMenuClick }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const submitSearch = (event) => {
    event.preventDefault();
    if (search.trim()) navigate(`/search?q=${encodeURIComponent(search.trim())}`);
  };

  return (
    <div className="flex items-center gap-3 mb-5">
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 rounded-lg border border-line-700 bg-card-900 text-muted-300 hover:text-ink-0 shrink-0"
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      <form onSubmit={submitSearch} className="relative flex-1 max-w-2xl">
        <label htmlFor="unibuzz-search" className="sr-only">
          Search UniBuzz
        </label>
        <Search
          size={18}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-400"
        />
        <input
          id="unibuzz-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search UniBuzz..."
          className="w-full bg-card-900 border border-line-700 rounded-full pl-11 pr-4 py-2.5 text-sm text-ink-0 placeholder:text-muted-400 focus:border-brand-500/50 focus:outline-none transition-colors"
        />
      </form>

      <div className="hidden md:flex items-center gap-1 ml-auto">
        <button
          onClick={() => navigate("/chat")}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-muted-300 hover:text-ink-0 hover:bg-card-800 transition-colors"
        >
          <MessageCircle size={18} />
          <span className="hidden xl:inline">Chat</span>
        </button>
        <button
          onClick={() => navigate("/dm")}
          className="relative flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-muted-300 hover:text-ink-0 hover:bg-card-800 transition-colors"
        >
          <Mail size={18} />
          <span className="hidden xl:inline">DM</span>
        </button>
      </div>

      <button disabled title="Notifications are not available yet" className="relative p-2.5 rounded-lg text-muted-500 cursor-not-allowed" aria-label="Notifications">
        <Bell size={19} />
      </button>

      <div className="relative" ref={ref}>
        <button
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-1.5 pl-1 pr-1.5 py-1 rounded-full hover:bg-card-800 transition-colors"
          aria-label="Open profile menu"
          aria-expanded={menuOpen}
        >
          <Avatar src={user?.avatar} size={34} />
          <ChevronDown size={15} className="text-muted-400 hidden sm:block" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 mt-2 w-52 bg-card-900 border border-line-700 rounded-xl shadow-soft py-1.5 z-50">
            <div className="px-3.5 py-2 border-b border-line-800 mb-1">
              <p className="text-sm font-semibold text-ink-0">{user?.name}</p>
              <p className="text-xs text-muted-400">@{user?.username}</p>
            </div>
            <button
              onClick={() => {
                navigate("/settings");
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-muted-300 hover:text-ink-0 hover:bg-card-800"
            >
              <User size={16} /> Profile
            </button>
            <button
              onClick={() => {
                navigate("/settings");
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-muted-300 hover:text-ink-0 hover:bg-card-800"
            >
              <Settings size={16} /> Settings
            </button>
            <button
              onClick={() => {
                logout();
                navigate("/login");
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-red-400 hover:bg-red-500/10"
            >
              <LogOut size={16} /> Log out
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
