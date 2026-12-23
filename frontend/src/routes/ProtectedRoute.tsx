
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

interface ProtectedRouteProps {
  allowedRoles?: string[];
}

function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  // Wait until session restoration finishes
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F1F7F1]">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-[#DCEBDD] border-t-[#164B36] rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[#718078] mt-4">
            Verifying your session...
          </p>
        </div>
      </div>
    );
  }

  // Redirect unauthenticated users to login
  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{ from: location }}
        replace
      />
    );
  }

  // Check whether the user's role is permitted
  if (
    allowedRoles &&
    !allowedRoles.some((role) => user?.roles?.includes(role))
  ) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
