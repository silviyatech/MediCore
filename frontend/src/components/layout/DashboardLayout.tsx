
import { useState, type ReactNode } from "react";
import { Menu, HeartPulse, Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";

import Sidebar from "./Sidebar";
import Header from "./Header";

interface DashboardLayoutProps {
  children: ReactNode;
}

function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="flex min-h-screen bg-[#F1F7F1]">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={closeSidebar}
      />

      <div className="flex min-w-0 flex-1 flex-col lg:ml-72">
        {/* Mobile Top Bar */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#DCEBDD] bg-white px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-lg p-2 text-[#164B36] hover:bg-[#DCEBDD]"
          >
            <Menu size={25} />
          </button>

          <div className="flex items-center gap-2">
            <HeartPulse size={24} className="text-[#267653]" />
            <span className="text-lg font-bold text-[#164B36]">
              MediCore
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigate("/notifications")}
            aria-label="Open notifications"
            className="rounded-lg p-2 text-[#164B36] hover:bg-[#DCEBDD]"
          >
            <Bell size={22} />
          </button>
        </div>

        <Header />

        <main className="min-w-0 flex-1 p-4 sm:p-6 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
