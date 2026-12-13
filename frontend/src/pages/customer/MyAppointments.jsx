
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  UserRound,
  XCircle,
  Eye,
  Edit,
  X,
  Scissors
} from "lucide-react";

import API from "../../services/api";
import "./MyAppointments.css";

function MyAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [modalType, setModalType] = useState("");

  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [saving, setSaving] = useState(false);

  const customer = JSON.parse(
    localStorage.getItem("customer") ||
    sessionStorage.getItem("customer") ||
    "null"
  );

  // Get tomorrow's date in Oman time
  const getTomorrowDate = () => {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Muscat",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(new Date());

    const year = Number(parts.find((p) => p.type === "year").value);
    const month = Number(parts.find((p) => p.type === "month").value);
    const day = Number(parts.find((p) => p.type === "day").value);

    const tomorrow = new Date(Date.UTC(year, month - 1, day + 1));

    return [
      tomorrow.getUTCFullYear(),
      String(tomorrow.getUTCMonth() + 1).padStart(2, "0"),
      String(tomorrow.getUTCDate()).padStart(2, "0")
    ].join("-");
  };

  // Convert saved date into YYYY-MM-DD
  const getDateInputValue = (date) => {
    if (!date) return "";

    const dateString = String(date);

    if (/^\d{4}-\d{2}-\d{2}/.test(dateString)) {
      return dateString.substring(0, 10);
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "";

    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Muscat",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(parsedDate);

    const year = parts.find((p) => p.type === "year").value;
    const month = parts.find((p) => p.type === "month").value;
    const day = parts.find((p) => p.type === "day").value;

    return `${year}-${month}-${day}`;
  };

  // Convert appointment time into minutes for sorting
  const convertTimeToMinutes = (time) => {
    if (!time) return 0;

    const match = String(time)
      .trim()
      .match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);

    if (!match) return 0;

    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const period = match[3]?.toUpperCase();

    if (period === "PM" && hours !== 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;

    return hours * 60 + minutes;
  };

  // Display appointment time in 12-hour format
  const formatTime = (time) => {
    if (!time) return "Not available";

    const match = String(time)
      .trim()
      .match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);

    if (!match) return time;

    let hours = Number(match[1]);
    const minutes = match[2];
    let period = match[3]?.toUpperCase();

    if (!period) {
      period = hours >= 12 ? "PM" : "AM";
      hours = hours % 12 || 12;
    }

    return `${String(hours).padStart(2, "0")}:${minutes} ${period}`;
  };

  // Convert saved time into a time slot
  const convertToTimeSlot = (time) => {
    if (!time) return "";

    const match = String(time)
      .trim()
      .match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);

    if (!match) return time;

    let hours = Number(match[1]);
    const minutes = match[2];
    let period = match[3]?.toUpperCase();

    if (!period) {
      period = hours >= 12 ? "PM" : "AM";
      hours = hours % 12 || 12;
    }

    return `${String(hours).padStart(2, "0")}:${minutes} ${period}`;
  };

  // Sort appointments by date and time
  const sortByDateAndTime = (a, b) => {
    const dateA = new Date(a.appointmentDate).getTime();
    const dateB = new Date(b.appointmentDate).getTime();

    if (dateA !== dateB) return dateA - dateB;

    return (
      convertTimeToMinutes(a.appointmentTime) -
      convertTimeToMinutes(b.appointmentTime)
    );
  };

  // Upcoming appointments
  const upcomingList = appointments
    .filter((appointment) => appointment.status === "Upcoming")
    .sort(sortByDateAndTime);

  // Completed appointments
  const completedList = appointments
    .filter((appointment) => appointment.status === "Completed")
    .sort(sortByDateAndTime);

  // Summary counts
  const totalAppointments = appointments.length;
  const upcomingAppointments = upcomingList.length;
  const completedAppointments = completedList.length;

  // Get customer appointments
  const fetchAppointments = async () => {
    try {
      setLoading(true);
      setError("");

      const customerId = customer?.id || customer?._id;

      if (!customerId) {
        setError("Please log in to view your appointments.");
        return;
      }

      const response = await API.get(
        `/appointments/customer/${customerId}`
      );

      const appointmentList = Array.isArray(response.data)
        ? response.data
        : response.data?.appointments || [];

      const activeAppointments = appointmentList.filter(
        (appointment) => appointment.status !== "Cancelled"
      );

      setAppointments(activeAppointments);
    } catch (err) {
      console.error(
        "Error fetching appointments:",
        err.response?.data || err
      );

      setError(
        err.response?.data?.message ||
        "Unable to load your appointments."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();

    // Check for completed appointments every minute
    const interval = setInterval(() => {
      fetchAppointments();
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  // Format appointment date
  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Muscat"
    });
  };

  // Open appointment details
  const openDetails = (appointment) => {
    setSelectedAppointment(appointment);
    setError("");
    setMessage("");
    setModalType("details");
  };

  // Open reschedule modal
  const openReschedule = (appointment) => {
    setSelectedAppointment(appointment);
    setNewDate(getDateInputValue(appointment.appointmentDate));
    setNewTime(convertToTimeSlot(appointment.appointmentTime));
    setError("");
    setMessage("");
    setModalType("reschedule");
  };

  const closeModal = () => {
    setSelectedAppointment(null);
    setModalType("");
    setNewDate("");
    setNewTime("");
    setError("");
  };

  // Cancel appointment
  const handleCancel = async (appointmentId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this appointment?"
    );

    if (!confirmed) return;

    try {
      setMessage("");
      setError("");

      await API.put(
        `/appointments/${appointmentId}/status`,
        { status: "Cancelled" }
      );

      setAppointments((prevAppointments) =>
        prevAppointments.filter(
          (appointment) => appointment._id !== appointmentId
        )
      );

      if (selectedAppointment?._id === appointmentId) {
        closeModal();
      }

      setMessage("Appointment cancelled successfully.");
    } catch (err) {
      console.error(
        "Error cancelling appointment:",
        err.response?.data || err
      );

      setError(
        err.response?.data?.message ||
        "Unable to cancel appointment."
      );
    }
  };

  const timeSlots = [
    "09:00 AM",
    "10:00 AM",
    "11:00 AM",
    "12:00 PM",
    "01:00 PM",
    "02:00 PM",
    "03:00 PM",
    "04:00 PM",
    "05:00 PM",
    "06:00 PM"
  ];

  // Reschedule appointment
  const handleReschedule = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!newDate || !newTime) {
      setError("Please select a date and time.");
      return;
    }

    if (newDate < getTomorrowDate()) {
      setError(
        "Please choose an appointment date from tomorrow onwards."
      );
      return;
    }

    try {
      setSaving(true);

      await API.put(
        `/appointments/${selectedAppointment._id}/reschedule`,
        {
          appointmentDate: newDate,
          appointmentTime: newTime
        }
      );

      setMessage("Appointment rescheduled successfully.");

      closeModal();
      await fetchAppointments();
    } catch (err) {
      console.error(
        "Error rescheduling appointment:",
        err.response?.data || err
      );

      setError(
        err.response?.data?.message ||
        "Unable to reschedule appointment."
      );
    } finally {
      setSaving(false);
    }
  };

  // Reusable appointment card
  const renderAppointmentCard = (appointment, isCompleted = false) => (
    <div
      className="appointment-card"
      key={appointment._id}
    >
      {/* Card Header */}
      <div className="appointment-card-header">
        <div>
          <h2>
            {appointment.serviceId?.name || "Salon Service"}
          </h2>

          <span className="appointment-category">
            {appointment.serviceId?.category || "Beauty Service"}
          </span>
        </div>

        <span
          className={`appointment-status ${
            isCompleted ? "completed" : "upcoming"
          }`}
        >
          {isCompleted ? "Completed" : "Upcoming"}
        </span>
      </div>

      {/* Appointment Details */}
      <div className="appointment-card-details">
        <div>
          <CalendarDays size={17} />
          <span>{formatDate(appointment.appointmentDate)}</span>
        </div>

        <div>
          <Clock size={17} />
          <span>{formatTime(appointment.appointmentTime)}</span>
        </div>

        <div>
          <Scissors size={17} />
          <span>
            Style: {appointment.styleName || "Not selected"}
          </span>
        </div>
      </div>

      {/* Card Footer */}
      <div className="appointment-card-footer">
        <h3>
          OMR{" "}
          {Number(
            appointment.totalAmount ?? appointment.price ?? 0
          ).toFixed(2)}
        </h3>

        <div className="appointment-actions">
          <button
            type="button"
            className="appointment-view-button"
            onClick={() => openDetails(appointment)}
          >
            <Eye size={16} />
            View Details
          </button>

          {!isCompleted && (
            <>
              <button
                type="button"
                className="appointment-reschedule-button"
                onClick={() => openReschedule(appointment)}
              >
                <Edit size={16} />
                Reschedule
              </button>

              <button
                type="button"
                className="appointment-cancel-button"
                onClick={() => handleCancel(appointment._id)}
              >
                <XCircle size={16} />
                Cancel
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="appointments-page">
      <div className="appointments-container">

        {/* Header */}
        <div className="appointments-header">
          <Link to="/dashboard" className="appointments-back">
            <ArrowLeft size={18} />
            Back to Dashboard
          </Link>

          <h1>My Appointments</h1>
          <p>View and manage your salon appointments.</p>
        </div>

        {/* Appointment Summary */}
        <div className="appointment-summary">
          <div className="appointment-summary-card">
            <CalendarDays size={25} />
            <div>
              <p>Total Appointments</p>
              <h2>{totalAppointments}</h2>
            </div>
          </div>

          <div className="appointment-summary-card">
            <Clock size={25} />
            <div>
              <p>Upcoming</p>
              <h2>{upcomingAppointments}</h2>
            </div>
          </div>

          <div className="appointment-summary-card">
            <UserRound size={25} />
            <div>
              <p>Completed</p>
              <h2>{completedAppointments}</h2>
            </div>
          </div>
        </div>

        {/* Success Message */}
        {message && (
          <div className="appointments-success">
            {message}
          </div>
        )}

        {/* Error Message */}
        {error && !selectedAppointment && (
          <div className="appointments-error">
            {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="appointments-loading">
            Loading appointments...
          </div>
        )}

        {/* Empty Appointments */}
        {!loading && !error && appointments.length === 0 && (
          <div className="no-appointments">
            <CalendarDays size={45} />

            <h2>No Appointments Yet</h2>
            <p>You have not booked any appointments yet.</p>

            <Link
              to="/services"
              className="book-appointment-button"
            >
              Book an Appointment
            </Link>
          </div>
        )}

        {/* Appointment List */}
        {!loading && appointments.length > 0 && (
          <div className="appointments-list">

            {/* Upcoming Appointments */}
            {upcomingList.length > 0 && (
              <>
                <h2 className="appointment-section-title">
                  Upcoming Appointments
                </h2>

                {upcomingList.map((appointment) =>
                  renderAppointmentCard(appointment, false)
                )}
              </>
            )}

            {/* Completed Appointments */}
            {completedList.length > 0 && (
              <>
                <h2 className="appointment-section-title">
                  Completed Appointments
                </h2>

                {completedList.map((appointment) =>
                  renderAppointmentCard(appointment, true)
                )}
              </>
            )}

          </div>
        )}

      </div>

      {/* Appointment Modal */}
      {selectedAppointment && (
        <div
          className="appointment-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="appointment-modal">

            <button
              type="button"
              className="appointment-modal-close"
              onClick={closeModal}
              aria-label="Close modal"
            >
              <X size={22} />
            </button>

            {/* View Details */}
            {modalType === "details" && (
              <>
                <h2>Appointment Details</h2>

                <div className="appointment-modal-details">
                  <p>
                    <strong>Service:</strong>{" "}
                    {selectedAppointment.serviceId?.name || "Salon Service"}
                  </p>

                  <p>
                    <strong>Category:</strong>{" "}
                    {selectedAppointment.serviceId?.category || "Not available"}
                  </p>

                  <p>
                    <strong>Style:</strong>{" "}
                    {selectedAppointment.styleName || "Not selected"}
                  </p>

                  <p>
                    <strong>Stylist:</strong>{" "}
                    {selectedAppointment.stylist || "Not assigned"}
                  </p>

                  <p>
                    <strong>Date:</strong>{" "}
                    {formatDate(selectedAppointment.appointmentDate)}
                  </p>

                  <p>
                    <strong>Time:</strong>{" "}
                    {formatTime(selectedAppointment.appointmentTime)}
                  </p>

                  <p>
                    <strong>Duration:</strong>{" "}
                    {selectedAppointment.duration || "Not available"} minutes
                  </p>

                  <p>
                    <strong>Original Price:</strong>{" "}
                    OMR{" "}
                    {Number(selectedAppointment.price || 0).toFixed(3)}
                  </p>

                  <p>
                    <strong>Loyalty Discount:</strong>{" "}
                    OMR{" "}
                    {Number(selectedAppointment.discountAmount || 0).toFixed(3)}
                  </p>

                  <p>
                    <strong>Total:</strong>{" "}
                    OMR{" "}
                    {Number(
                      selectedAppointment.totalAmount ??
                      selectedAppointment.price ??
                      0
                    ).toFixed(3)}
                  </p>

                  <p>
                    <strong>Payment Method:</strong>{" "}
                    {selectedAppointment.paymentMethod || "Not available"}
                  </p>

                  <p>
                    <strong>Payment Status:</strong>{" "}
                    {selectedAppointment.paymentStatus || "Not available"}
                  </p>

                  <p>
                    <strong>Status:</strong>{" "}
                    {selectedAppointment.status}
                  </p>
                </div>

                <button
                  type="button"
                  className="appointment-modal-button"
                  onClick={closeModal}
                >
                  Close
                </button>
              </>
            )}

            {/* Reschedule */}
            {modalType === "reschedule" && (
              <>
                <h2>Reschedule Appointment</h2>

                <p className="reschedule-description">
                  Your current appointment date and time are already selected.
                  Change either one if you need to.
                </p>

                <div className="current-appointment-info">
                  <span>Current appointment</span>

                  <strong>
                    {formatDate(selectedAppointment.appointmentDate)}
                  </strong>

                  <strong>
                    {formatTime(selectedAppointment.appointmentTime)}
                  </strong>
                </div>

                <form
                  className="reschedule-form"
                  onSubmit={handleReschedule}
                >
                  <label htmlFor="reschedule-date">
                    New Appointment Date
                  </label>

                  <input
                    id="reschedule-date"
                    type="date"
                    value={newDate}
                    min={getTomorrowDate()}
                    onChange={(e) => {
                      setNewDate(e.target.value);
                      setError("");
                    }}
                    required
                  />

                  <label htmlFor="reschedule-time">
                    New Appointment Time
                  </label>

                  <select
                    id="reschedule-time"
                    value={newTime}
                    onChange={(e) => {
                      setNewTime(e.target.value);
                      setError("");
                    }}
                    required
                  >
                    <option value="">Select a time</option>

                    {newTime && !timeSlots.includes(newTime) && (
                      <option value={newTime}>
                        {newTime}
                      </option>
                    )}

                    {timeSlots.map((time) => (
                      <option key={time} value={time}>
                        {time}
                      </option>
                    ))}
                  </select>

                  {error && (
                    <div className="appointments-error modal-error">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="appointment-modal-button"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>

                  <button
                    type="button"
                    className="appointment-modal-cancel"
                    onClick={closeModal}
                  >
                    Cancel
                  </button>
                </form>
              </>
            )}

          </div>
        </div>
      )}

    </div>
  );
}

export default MyAppointments;
