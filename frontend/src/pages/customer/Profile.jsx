import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowLeft,
  UserRound,
  Mail,
  Phone,
  Save,
  Camera,
  Upload
} from "lucide-react";

import API from "../../services/api";
import "./Profile.css";

//const SERVER_URL = "http://localhost:5000";
const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:5000";

function Profile() {
  const fileInputRef = useRef(null);

  const [customerId, setCustomerId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [profilePicture, setProfilePicture] = useState("");
  const [selectedPicture, setSelectedPicture] = useState(null);
  const [previewPicture, setPreviewPicture] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Get the customer ID from localStorage or sessionStorage
  useEffect(() => {
    const storedCustomer =
      localStorage.getItem("customer") ||
      sessionStorage.getItem("customer");

    if (!storedCustomer) {
      setError("Please login to view your profile.");
      setLoading(false);
      return;
    }

    try {
      const customer = JSON.parse(storedCustomer);
      const id = customer.id || customer._id;

      if (!id) {
        setError("Customer information could not be found.");
        setLoading(false);
        return;
      }

      setCustomerId(id);
    } catch (err) {
      console.error("Customer data error:", err);
      setError("Unable to read customer information.");
      setLoading(false);
    }
  }, []);

  // Convert the stored picture path into a full URL
  const getProfilePictureUrl = (picture) => {
    if (!picture) return "";

    if (picture.startsWith("http")) {
      return picture;
    }

    return `${SERVER_URL}${picture}`;
  };

  // Update customer information in browser storage
  const updateStoredCustomer = (updatedCustomer) => {
    const localCustomer = localStorage.getItem("customer");
    const sessionCustomer = sessionStorage.getItem("customer");

    if (localCustomer) {
      const oldCustomer = JSON.parse(localCustomer);

      localStorage.setItem(
        "customer",
        JSON.stringify({
          ...oldCustomer,
          ...updatedCustomer
        })
      );
    }

    if (sessionCustomer) {
      const oldCustomer = JSON.parse(sessionCustomer);

      sessionStorage.setItem(
        "customer",
        JSON.stringify({
          ...oldCustomer,
          ...updatedCustomer
        })
      );
    }
  };

  // Load customer profile from the backend
  useEffect(() => {
    if (!customerId) return;

    const fetchProfile = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await API.get(
          `/customers/${customerId}`
        );

        const customer =
          response.data.customer || response.data;

        setName(customer.name || "");
        setEmail(customer.email || "");
        setPhone(customer.phone || "");
        setProfilePicture(customer.profilePicture || "");

        updateStoredCustomer(customer);
      } catch (err) {
        console.error("Load profile error:", err);

        setError(
          err.response?.data?.message ||
          "Unable to load your profile."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [customerId]);

  // Select a profile picture
  const handlePictureChange = (event) => {
    const file = event.target.files[0];

    setError("");
    setSuccess("");

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Picture size must be less than 5 MB.");
      event.target.value = "";
      return;
    }

    setSelectedPicture(file);

    const previewUrl = URL.createObjectURL(file);
    setPreviewPicture(previewUrl);
  };

  // Upload profile picture
  const handleUploadPicture = async () => {
    if (!selectedPicture) {
      setError("Please select a picture.");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setSuccess("");

      const formData = new FormData();

      formData.append("profilePicture", selectedPicture);

      const response = await API.put(
        `/customers/${customerId}/profile-picture`,
        formData
      );

      const customer =
        response.data.customer || response.data;

      setProfilePicture(customer.profilePicture || "");
      setSelectedPicture(null);
      setPreviewPicture("");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      updateStoredCustomer(customer);

      setSuccess("Profile picture uploaded successfully.");
    } catch (err) {
      console.error("Upload picture error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to upload profile picture."
      );
    } finally {
      setUploading(false);
    }
  };

  // Save name and phone
  const handleSaveChanges = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!name.trim() || !phone.trim()) {
      setError("Name and phone are required.");
      return;
    }

    if (!/^[79]\d{7}$/.test(phone)) {
      setError("Please enter a valid Omani phone number.");
      return;
    }

    try {
      setSaving(true);

      const response = await API.put(
        `/customers/${customerId}`,
        {
          name: name.trim(),
          phone: phone.trim()
        }
      );

      const customer =
        response.data.customer || response.data;

      setName(customer.name || "");
      setPhone(customer.phone || "");

      updateStoredCustomer(customer);

      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      console.error("Save profile error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to update your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-page">
        <div className="profile-container">
          <p>Loading your profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-container">

        {/* Back button */}
        <Link to="/dashboard" className="profile-back">
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        {/* Page heading */}
        <div className="profile-header">
          <h1>My Profile</h1>
          <p>Manage your personal information</p>
        </div>

        <div className="profile-card">

          {/* Profile picture */}
          <div className="profile-picture-section">

            <div className="profile-picture">
              {previewPicture || profilePicture ? (
                <img
                  src={
                    previewPicture ||
                    getProfilePictureUrl(profilePicture)
                  }
                  alt="Customer profile"
                />
              ) : (
                <UserRound size={65} />
              )}
            </div>

            <h3>{name || "Customer"}</h3>
            <p>{email}</p>

            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={handlePictureChange}
              hidden
            />

            <button
              type="button"
              className="profile-upload-button"
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera size={17} />
              Choose Picture
            </button>

            {selectedPicture && (
              <button
                type="button"
                className="profile-upload-button"
                onClick={handleUploadPicture}
                disabled={uploading}
              >
                <Upload size={17} />
                {uploading ? "Uploading..." : "Upload Picture"}
              </button>
            )}

            <small>
              Accepted image files. Maximum size: 5 MB.
            </small>
          </div>

          {/* Personal information */}
          <form
            className="profile-form"
            onSubmit={handleSaveChanges}
          >
            <h2>Personal Information</h2>

            {/* Name */}
            <div className="profile-form-group">
              <label htmlFor="profile-name">
                Full Name
              </label>

              <div className="profile-input-wrapper">
                <UserRound size={18} />

                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(event) =>
                    setName(event.target.value)
                  }
                  placeholder="Enter your full name"
                  required
                />
              </div>
            </div>

            {/* Email - Read only */}
            <div className="profile-form-group">
              <label htmlFor="profile-email">
                Email Address
              </label>

              <div className="profile-input-wrapper">
                <Mail size={18} />

                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  readOnly
                  className="profile-readonly"
                />
              </div>

              <small>
                Your email address cannot be changed here.
              </small>
            </div>

            {/* Phone */}
            <div className="profile-form-group">
              <label htmlFor="profile-phone">
                Phone Number
              </label>

              <div className="profile-input-wrapper">
                <Phone size={18} />

                <input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(event) =>
                    setPhone(event.target.value)
                  }
                  placeholder="Enter your phone number"
                  maxLength="8"
                  required
                />
              </div>

              <small>
                Enter your 8-digit Omani phone number.
              </small>
            </div>

            {/* Messages */}
            {error && (
              <div className="profile-error">
                {error}
              </div>
            )}

            {success && (
              <div className="profile-success">
                {success}
              </div>
            )}

            {/* Save button */}
            <button
              type="submit"
              className="profile-save-button"
              disabled={saving}
            >
              <Save size={18} />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Profile;