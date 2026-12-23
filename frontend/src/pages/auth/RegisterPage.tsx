
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Activity, UserPlus } from "lucide-react";
import { registerUser } from "../../services/authService";

function RegisterPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: "",
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    password_confirm: "",
  });

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleRegister = async (
    event: React.FormEvent
  ) => {
    event.preventDefault();
    setError("");

    if (formData.password !== formData.password_confirm) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      await registerUser(formData);
      navigate("/login", {
        state: { message: "Registration successful. Please sign in." },
      });
    } catch (err: any) {
      const responseData = err.response?.data;

      if (responseData) {
        const firstError = Object.values(responseData)
          .flat()
          .find((value) => typeof value === "string");

        setError(
          typeof firstError === "string"
            ? firstError
            : "Registration failed. Please check your details."
        );
      } else {
        setError("Unable to connect to the server. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const fields = [
    { name: "username", label: "Username", type: "text" },
    { name: "first_name", label: "First Name", type: "text" },
    { name: "last_name", label: "Last Name", type: "text" },
    { name: "email", label: "Email Address", type: "email" },
    { name: "password", label: "Password", type: "password" },
    {
      name: "password_confirm",
      label: "Confirm Password",
      type: "password",
    },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F1F7F1] px-4 py-10">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl p-8">

        <div className="flex flex-col items-center mb-7">
          <div className="w-14 h-14 bg-[#164B36] rounded-2xl flex items-center justify-center mb-3">
            <Activity size={30} className="text-white" />
          </div>

          <h1 className="text-3xl font-bold text-[#164B36]">
            MediCore
          </h1>

          <p className="text-gray-500 text-sm mt-2">
            Create your patient account
          </p>
        </div>

        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-[#26352D]">
            Patient Registration
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Enter your details to get started.
          </p>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          {fields.map((field) => (
            <div key={field.name}>
              <label className="block text-sm font-medium text-[#26352D] mb-2">
                {field.label}
              </label>

              <input
                type={field.type}
                name={field.name}
                value={formData[field.name as keyof typeof formData]}
                onChange={handleChange}
                required
                minLength={field.name === "password" ? 8 : undefined}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-[#267653]"
                placeholder={`Enter ${field.label.toLowerCase()}`}
              />
            </div>
          ))}

          {error && (
            <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-2 bg-[#164B36] hover:bg-[#267653] disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition-colors"
          >
            <UserPlus size={19} />
            {isSubmitting ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-[#267653] font-semibold hover:underline"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export default RegisterPage;
