import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import RightSidebar from "./RightSidebar";
import MobileNav from "./MobileNav";

export default function AppLayout({ showRightSidebar = true }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-bg-950">
      <div className="flex max-w-[1600px] mx-auto">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="flex-1 min-w-0 px-4 md:px-6 pt-5 pb-24 lg:pb-8">
          <Topbar onMenuClick={() => setSidebarOpen(true)} />
          <div className="flex gap-6">
            <div className="flex-1 min-w-0">
              <Outlet />
            </div>
            {showRightSidebar && <RightSidebar />}
          </div>
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
