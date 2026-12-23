
import {
  LayoutDashboard,
  Users,
  UserCog,
  CalendarDays,
  ListOrdered,
  FileText,
  FlaskConical,
  Pill,
  CreditCard,
  BedDouble,
  Bell,
  LogOut,
  X,
} from "lucide-react";

import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { USER_ROLES } from "../../utils/roles";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user, logout } = useAuth();

  const roles = user?.roles ?? [];

  const admin = roles.includes(USER_ROLES.SUPER_ADMIN);
  const receptionist = roles.includes(USER_ROLES.RECEPTIONIST);
  const doctor = roles.includes(USER_ROLES.DOCTOR);
  const nurse = roles.includes(USER_ROLES.NURSE);
  const patient = roles.includes(USER_ROLES.PATIENT);
  const laboratory = roles.includes(USER_ROLES.LABORATORY_TECHNICIAN);
  const pharmacist = roles.includes(USER_ROLES.PHARMACIST);
  const accountant = roles.includes(USER_ROLES.ACCOUNTANT);

  const navigation = [
    {
      name: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard,
      visible: true,
    },
    {
      name: "Patients",
      path: "/patients",
      icon: Users,
      visible: admin || receptionist || doctor || nurse,
    },
    {
      name: "Staff & Doctors",
      path: "/staff",
      icon: UserCog,
      visible: admin || receptionist,
    },
    {
      name: "Appointments",
      path: "/appointments",
      icon: CalendarDays,
      visible: admin || receptionist || doctor || patient,
    },
    {
      name: "Queue Management",
      path: "/queue",
      icon: ListOrdered,
      visible: admin || receptionist || doctor || nurse,
    },
    {
      name: "Medical Records",
      path: "/medical-records",
      icon: FileText,
      visible: admin || doctor || nurse || patient,
    },
    {
      name: "Prescriptions",
      path: "/prescriptions",
      icon: Pill,
      visible: admin || doctor,
    },
    {
      name: "Laboratory",
      path: "/laboratory",
      icon: FlaskConical,
      visible:
        admin || doctor || nurse || laboratory || receptionist || patient,
    },
    {
      name: "Pharmacy",
      path: "/pharmacy",
      icon: Pill,
      visible:
        admin ||
        pharmacist ||
        doctor ||
        nurse ||
        receptionist ||
        accountant ||
        patient,
    },
    {
      name: "Billing",
      path: "/billing",
      icon: CreditCard,
      visible: admin || receptionist || accountant || doctor || patient,
    },
     {
      name: "Inpatient",
      path: "/inpatient",
      icon: BedDouble,
      visible: admin || receptionist || doctor || nurse || patient,
    },
    {
      name: "Notifications",
      path: "/notifications",
      icon: Bell,
      visible: true,
    },
  ];

  const visibleNavigation = navigation.filter((item) => item.visible);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#164B36] text-white transition-transform duration-300 lg:translate-x-0 " +
          (isOpen ? "translate-x-0" : "-translate-x-full")
        }
      >
        <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
          <div>
            <h1 className="text-2xl font-bold tracking-wide">MediCore</h1>
            <p className="text-xs text-green-200">Hospital Management</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-white/10 lg:hidden"
          >
            <X size={22} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-6">
          {visibleNavigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all " +
                  (isActive
                    ? "bg-[#267653] text-white shadow-md"
                    : "text-green-100 hover:bg-white/10 hover:text-white")
                }
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 px-3">
            <p className="text-sm font-semibold">
              {user?.username ?? user?.email ?? "User"}
            </p>
            <p className="text-xs text-green-200">{roles.join(", ")}</p>
          </div>

          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-green-100 transition hover:bg-red-500/20 hover:text-white"
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
