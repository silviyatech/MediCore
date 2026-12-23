
import DashboardLayout from "../components/layout/DashboardLayout";

interface ModulePlaceholderProps {
  title: string;
}

function ModulePlaceholder({ title }: ModulePlaceholderProps) {
  return (
    <DashboardLayout>
      <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-xl border border-[#DCEBDD] bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-[#164B36]">
          {title}
        </h1>

        <p className="mt-3 text-sm text-gray-500">
          This module is currently under development.
        </p>
      </div>
    </DashboardLayout>
  );
}

export default ModulePlaceholder;
