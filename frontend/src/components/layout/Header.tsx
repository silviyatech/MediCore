import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Search,
  ChevronDown,
  UserRound,
  Settings,
  LogOut,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { getNotifications } from "../../services/notificationService";

function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profileOpen, setProfileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadUnreadCount = useCallback(async () => {
    try {
      const response = await getNotifications({
        is_read: false,
      });

      setUnreadCount(response.count);
    } catch {
      // Keep the header usable if notifications cannot be loaded.
    }
  }, []);

  useEffect(() => {
    void loadUnreadCount();

    const handleUpdate = () => {
      void loadUnreadCount();
    };

    window.addEventListener("notifications:updated", handleUpdate);

    const interval = window.setInterval(loadUnreadCount, 60000);

    return () => {
      window.removeEventListener("notifications:updated", handleUpdate);
      window.clearInterval(interval);
    };
  }, [loadUnreadCount]);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const fullName =
    `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() ||
    user?.username ||
    "User";

  const role = user?.roles?.[0] || "Hospital User";

  return (
    <header className="sticky top-0 z-30 hidden h-20 items-center justify-between border-b border-[#E3EBE4] bg-white px-8 lg:flex">
      {/* Search */}
      <div className="relative w-full max-w-md">
        <Search
          size={19}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-[#718078]"
        />

        <input
          type="text"
          placeholder="Search patients, appointments..."
          className="w-full rounded-xl border border-transparent bg-[#F1F7F1] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#70A987] focus:bg-white"
        />
      </div>

      {/* Right Actions */}
      <div className="ml-6 flex items-center gap-5">
        <button
          type="button"
          aria-label={`Notifications, ${unreadCount} unread`}
          onClick={() => navigate("/notifications")}
          className="relative flex h-11 w-11 items-center justify-center rounded-xl text-[#52665A] transition hover:bg-[#F1F7F1]"
        >
          <Bell size={21} />

          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[10px] font-bold text-white">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-[#F1F7F1]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#DCEBDD] font-bold text-[#164B36]">
              {fullName.charAt(0).toUpperCase()}
            </div>

            <div className="hidden text-left sm:block">
              <p className="text-sm font-semibold text-[#26352D]">
                {fullName}
              </p>
              <p className="text-xs text-[#718078]">{role}</p>
            </div>

            <ChevronDown size={17} className="text-[#718078]" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-14 w-56 rounded-xl border border-[#E3EBE4] bg-white py-2 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate("/notification-preferences");
                }}
                className="flex w-full items-center gap-3 px-4 py-3 text-sm text-[#26352D] hover:bg-[#F1F7F1]"
              >
                <Settings size={17} />
                Notification Preferences
              </button>

              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="flex w-full items-center gap-3 px-4 py-3 text-sm text-[#26352D] hover:bg-[#F1F7F1]"
              >
                <UserRound size={17} />
                My Profile
              </button>

              <div className="my-1 border-t border-[#E3EBE4]" />

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50"
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;