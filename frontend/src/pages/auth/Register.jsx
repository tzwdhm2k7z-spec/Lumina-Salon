
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../../services/api";
import "./Register.css";

function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: ""
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (formData.password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const omanPhoneRegex = /^[79]\d{7}$/;

if (!omanPhoneRegex.test(formData.phone)) {
  setError("Please enter a valid Omani mobile number (8 digits, starting with 7 or 9).");
  return;
}
    try {
      setLoading(true);

      // Step 1: Register the customer
      await API.post("/customers/register", {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone,
        password: formData.password
      });

      // Step 2: Automatically log in the new customer
      const loginResponse = await API.post("/customers/login", {
        email: formData.email.trim(),
        password: formData.password
      });

      // Step 3: Save login information
      const { token, customer } = loginResponse.data;

      localStorage.setItem("token", token);
      localStorage.setItem("customer", JSON.stringify(customer));

      // Step 4: Show success message
      setSuccess("Account created successfully! Redirecting to dashboard...");

      // Step 5: Go to Dashboard
      setTimeout(() => {
        navigate("/dashboard");
      }, 1000);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-card">

        <h1>Create Account</h1>

        <p className="register-subtitle">
          Join Lumina Salon & Spa LLC
        </p>

        <form onSubmit={handleSubmit}>

          <label>Full Name</label>
          <input
            type="text"
            name="name"
            placeholder="Enter your full name"
            value={formData.name}
            onChange={handleChange}
            required
          />

          <label>Email Address</label>
          <input
            type="email"
            name="email"
            placeholder="Enter your email address"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <label>Phone Number</label>
<input
  type="tel"
  name="phone"
  placeholder="Example: 91234567"
  value={formData.phone}
  onChange={handleChange}
  maxLength={8}
  pattern="[79][0-9]{7}"
  inputMode="numeric"
  required
/>

          <label>Password</label>
          <input
            type="password"
            name="password"
            placeholder="Create a password"
            value={formData.password}
            onChange={handleChange}
            minLength={6}
            required
          />

          <label>Confirm Password</label>
          <input
            type="password"
            name="confirmPassword"
            placeholder="Confirm your password"
            value={formData.confirmPassword}
            onChange={handleChange}
            required
          />

          {error && (
            <p className="register-error">{error}</p>
          )}

          {success && (
            <p className="register-success">{success}</p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Creating Account..." : "Create Account"}
          </button>

        </form>

        <p className="register-login">
          Already have an account?{" "}
          <Link to="/login">Login</Link>
        </p>

      </div>
    </div>
  );
}

export default Register;
