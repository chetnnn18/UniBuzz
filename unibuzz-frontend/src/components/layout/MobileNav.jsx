import { NavLink } from "react-router-dom";
import { Home, PlusCircle, UsersRound, ShoppingBag, Mail } from "lucide-react";

const items = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/communities", label: "Communities", icon: UsersRound },
  { to: "/add-post", label: "Post", icon: PlusCircle, cta: true },
  { to: "/marketplace", label: "Market", icon: ShoppingBag },
  { to: "/dm", label: "DM", icon: Mail },
];

export default function MobileNav() {
  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 glass border-t border-line-800 flex items-center justify-around py-2 px-2">
      {items.map((item) =>
        item.cta ? (
          <NavLink
            key={item.to}
            to={item.to}
            className="flex flex-col items-center justify-center -mt-5"
          >
            <span className="w-12 h-12 rounded-full bg-brand-500 flex items-center justify-center shadow-[0_8px_20px_-6px_rgba(255,122,0,0.7)]">
              <item.icon size={22} className="text-white" />
            </span>
          </NavLink>
        ) : (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[10px] font-medium ${
                isActive ? "text-brand-400" : "text-muted-400"
              }`
            }
          >
            <item.icon size={20} strokeWidth={2} />
            {item.label}
          </NavLink>
        )
      )}
    </nav>
  );
}
