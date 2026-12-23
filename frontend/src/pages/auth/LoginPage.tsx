
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, LockKeyhole, Mail } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { USER_ROLES } from "../../utils/roles";

function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handle role-based login
  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setIsSubmitting(true);

    try {
      // Authenticate user and retrieve fresh profile
      const loggedInUser = await login({ email, password });

      const roles = loggedInUser.roles || [];

      let destination = "/dashboard";

      if (roles.includes(USER_ROLES.SUPER_ADMIN)) {
        destination = "/dashboard";
      } else if (roles.includes(USER_ROLES.DOCTOR)) {
        destination = "/appointments";
      } else if (roles.includes(USER_ROLES.PATIENT)) {
        destination = "/appointments";
      } else if (roles.includes(USER_ROLES.RECEPTIONIST)) {
        destination = "/patients";
      } else if (roles.includes(USER_ROLES.NURSE)) {
        destination = "/patients";
      } else if (roles.includes(USER_ROLES.LABORATORY_TECHNICIAN)) {
        destination = "/laboratory";
      } else if (roles.includes(USER_ROLES.PHARMACIST)) {
        destination = "/pharmacy";
      } else if (roles.includes(USER_ROLES.ACCOUNTANT)) {
        destination = "/billing";
      }

      navigate(destination, { replace: true });

    } catch {
      setError("Invalid email or password. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F1F7F1] px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">

        {/* Brand */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-[#164B36] rounded-2xl flex items-center justify-center mb-4">
            <Activity size={34} className="text-white" />
          </div>

          <h1 className="text-3xl font-bold text-[#164B36]">
            MediCore
          </h1>

          <p className="text-gray-500 text-sm mt-2">
            Integrated Smart Hospital Management System
          </p>
        </div>

        {/* Welcome */}
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-[#26352D]">
            Welcome Back
          </h2>

          <p className="text-gray-500 text-sm mt-1">
            Sign in to access your account.
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-5">

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-[#26352D] mb-2">
              Email Address
            </label>

            <div className="relative">
              <Mail
                size={19}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                autoComplete="email"
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-[#267653] focus:border-transparent"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-[#26352D] mb-2">
              Password
            </label>

            <div className="relative">
              <LockKeyhole
                size={19}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                autoComplete="current-password"
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-[#267653] focus:border-transparent"
              />
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg">
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#164B36] hover:bg-[#267653] disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition-colors"
          >
            {isSubmitting ? "Signing in..." : "Sign In"}
          </button>

        </form>

        {/* Footer */}
        <p className="text-center text-xs text-gray-400 mt-8">
          © 2026 MediCore. All rights reserved.
        </p>

      </div>
    </div>
  );
}

export default LoginPage;
