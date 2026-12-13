
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../../services/api";
import "./ForgotPassword.css";

function ForgotPassword() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [emailVerified, setEmailVerified] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Step 1: Verify email
  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      setLoading(true);

      const response = await API.post("/customers/forgot-password", {
        email: email.trim()
      });

      setEmailVerified(true);
      setMessage(response.data.message);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to verify email. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Update password
  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await API.post("/customers/reset-password", {
        email: email.trim(),
        password: password
      });

      setMessage(response.data.message);

      setTimeout(() => {
        navigate("/login");
      }, 1500);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forgot-page">
      <div className="forgot-card">

        <div className="forgot-heading">
          <h1>Lumina</h1>
          <h2>Salon & Spa LLC</h2>

          <h3>
            {emailVerified ? "Create New Password" : "Forgot Password?"}
          </h3>

          <p>
            {emailVerified
              ? "Enter your new password below."
              : "Enter your registered email address to reset your password."}
          </p>
        </div>

        {!emailVerified ? (
          // Email form
          <form onSubmit={handleVerifyEmail}>

            <label>Email Address</label>

            <input
              type="email"
              placeholder="Enter your registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            {error && (
              <p className="forgot-error">{error}</p>
            )}

            <button type="submit" disabled={loading}>
              {loading ? "Verifying..." : "Verify Email"}
            </button>

          </form>
        ) : (
          // New password form
          <form onSubmit={handleUpdatePassword}>

            <p className="forgot-success">
              {message}
            </p>

            <label>New Password</label>

            <input
              type="password"
              placeholder="Enter your new password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />

            <label>Confirm New Password</label>

            <input
              type="password"
              placeholder="Confirm your new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            {error && (
              <p className="forgot-error">{error}</p>
            )}

            {message && (
              <p className="forgot-success">{message}</p>
            )}

            <button type="submit" disabled={loading}>
              {loading ? "Updating..." : "Update Password"}
            </button>

          </form>
        )}

        <div className="forgot-footer">
          <Link to="/login">Back to Login</Link>
        </div>

      </div>
    </div>
  );
}

export default ForgotPassword;
