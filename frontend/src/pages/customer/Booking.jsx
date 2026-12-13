
import { useEffect, useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Clock, Sparkles, Check } from "lucide-react";
import API from "../../services/api";
import "./Booking.css";

function Booking() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const serviceId = searchParams.get("serviceId");

  const [services, setServices] = useState([]);
  const [selectedStyle, setSelectedStyle] = useState(null);

  const [appointmentDate, setAppointmentDate] = useState("");
  const [appointmentTime, setAppointmentTime] = useState("");

  const [paymentMethod, setPaymentMethod] = useState("Card");
  const [pointsToUse, setPointsToUse] = useState(0);
  const [loyaltyPoints, setLoyaltyPoints] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const customer =
    JSON.parse(localStorage.getItem("customer")) ||
    JSON.parse(sessionStorage.getItem("customer"));

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [servicesResponse, customerResponse] = await Promise.all([
          API.get("/services"),
          API.get(`/customers/${customer.id}`)
        ]);

        setServices(servicesResponse.data.services || []);

        setLoyaltyPoints(
          customerResponse.data.customer?.loyaltyPoints || 0
        );

      } catch (err) {
        try {
          const response = await API.get("/services");
          setServices(response.data.services || []);
        } catch {
          setError("Unable to load services.");
        }
      } finally {
        setLoading(false);
      }
    };

    if (customer?.id) {
      fetchData();
    } else {
      setLoading(false);
      setError("Please log in before booking.");
    }
  }, []);

  const selectedService = services.find(
    (service) => service._id === serviceId
  );

  // Calculate loyalty discount
  const discountAmount =
    pointsToUse === 20 ? 5 :
    pointsToUse === 15 ? 3 :
    pointsToUse === 10 ? 2 : 0;

  const originalPrice = selectedStyle
    ? Number(selectedStyle.price)
    : 0;

  const finalPrice = Math.max(0, originalPrice - discountAmount);

  const handleBooking = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedStyle) {
      setError("Please choose your preferred style.");
      return;
    }

    if (!appointmentDate || !appointmentTime) {
      setError("Please choose your appointment date and time.");
      return;
    }

    if (!customer) {
      setError("Please log in before booking.");
      return;
    }

    try {
      const response = await API.post("/appointments", {
        serviceId,
        styleId: selectedStyle._id,
        stylist: "Any Available Stylist",
        appointmentDate,
        appointmentTime,
        paymentMethod,
        pointsToUse
      });

      setSuccess(
        `Your appointment has been booked successfully. ${
          response.data.loyalty?.pointsUsed
            ? `You used ${response.data.loyalty.pointsUsed} points and received an OMR ${response.data.loyalty.discountAmount} discount.`
            : ""
        }`
      );

      setTimeout(() => {
        navigate("/appointments");
      }, 1800);

    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to book appointment."
      );
    }
  };

  if (loading) {
    return <div className="booking-page">Loading services...</div>;
  }

  if (!selectedService) {
    return (
      <div className="booking-page">
        <p>{error || "Service not found."}</p>
        <Link to="/services">Back to Services</Link>
      </div>
    );
  }

  return (
    <div className="booking-page">
      <div className="booking-container">

        <Link
          to={`/services?serviceId=${serviceId}`}
          className="back-link"
        >
          <ArrowLeft size={18} />
          Back to Service
        </Link>

        <div className="booking-header">
          <Sparkles size={28} />
          <h1>Book an Appointment</h1>
          <p>Choose your preferred style and appointment details.</p>
        </div>

        <form onSubmit={handleBooking}>

          {/* Selected Service */}
          <div className="booking-section">
            <h2>Selected Service</h2>

            <div className="selected-service-card">
              <h3>{selectedService.name}</h3>
              <p>{selectedService.description}</p>
            </div>
          </div>

          {/* Choose Style */}
          <div className="booking-section">
            <h2>Choose Your Style</h2>

            <div className="booking-styles-grid">
              {selectedService.styles?.map((style) => (
                <div
                  key={style._id}
                  className={`booking-style-card ${
                    selectedStyle?._id === style._id
                      ? "active-style"
                      : ""
                  }`}
                  onClick={() => setSelectedStyle(style)}
                >
                  <div className="style-card-header">
                    <h3>{style.name}</h3>

                    {selectedStyle?._id === style._id && (
                      <Check size={20} />
                    )}
                  </div>

                  <p>{style.description}</p>

                  <div className="style-duration">
                    <Clock size={16} />
                    {style.duration} minutes
                  </div>

                  <h4>
                    OMR {Number(style.price).toFixed(3)}
                  </h4>

                  <button
                    type="button"
                    className="select-style-button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedStyle(style);
                    }}
                  >
                    {selectedStyle?._id === style._id
                      ? "Selected"
                      : "Choose This Style"}
                  </button>
                </div>
              ))}
            </div>

            {(!selectedService.styles ||
              selectedService.styles.length === 0) && (
              <p>No styles are available for this service.</p>
            )}
          </div>

          {/* Appointment Date and Time */}
          <div className="booking-section">
            <h2>Appointment Date & Time</h2>

            <label>Choose Date</label>
            <input
              type="date"
              value={appointmentDate}
              min={new Date().toISOString().split("T")[0]}
              onChange={(e) => setAppointmentDate(e.target.value)}
              required
            />

            <label>Choose Time</label>
            <select
              value={appointmentTime}
              onChange={(e) => setAppointmentTime(e.target.value)}
              required
            >
              <option value="">Select appointment time</option>
              <option value="09:00">09:00 AM</option>
              <option value="10:00">10:00 AM</option>
              <option value="11:00">11:00 AM</option>
              <option value="12:00">12:00 PM</option>
              <option value="13:00">01:00 PM</option>
              <option value="14:00">02:00 PM</option>
              <option value="15:00">03:00 PM</option>
              <option value="16:00">04:00 PM</option>
              <option value="17:00">05:00 PM</option>
              <option value="18:00">06:00 PM</option>
            </select>
          </div>

          {/* Loyalty Rewards */}
          <div className="booking-section">
            <h2>Loyalty Rewards</h2>

            <p>
              Your available points: <strong>{loyaltyPoints}</strong>
            </p>

            <label>Choose Your Reward</label>

            <select
              value={pointsToUse}
              onChange={(e) => setPointsToUse(Number(e.target.value))}
            >
              <option value={0}>No reward</option>

              {loyaltyPoints >= 10 && (
                <option value={10}>
                  10 points - 2 OMR discount
                </option>
              )}

              {loyaltyPoints >= 15 && (
                <option value={15}>
                  15 points - 3 OMR discount
                </option>
              )}

              {loyaltyPoints >= 20 && (
                <option value={20}>
                  20 points - 5 OMR discount
                </option>
              )}
            </select>

            {loyaltyPoints < 10 && (
              <p>
                You need {10 - loyaltyPoints} more points to unlock your first reward.
              </p>
            )}
          </div>

          {/* Payment Method */}
          <div className="booking-section">
            <h2>Payment Method</h2>

            <label>
              <input
                type="radio"
                name="paymentMethod"
                value="Card"
                checked={paymentMethod === "Card"}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
              Card (Demo Payment)
            </label>

            <label>
              <input
                type="radio"
                name="paymentMethod"
                value="Cash"
                checked={paymentMethod === "Cash"}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
              Cash at Salon
            </label>
          </div>

          {/* Booking Summary */}
          {selectedStyle && (
            <div className="booking-summary">
              <h3>Booking Summary</h3>

              <p>Service: {selectedService.name}</p>
              <p>Style: {selectedStyle.name}</p>
              <p>Duration: {selectedStyle.duration} minutes</p>

              <p>
                Original Price: OMR {originalPrice.toFixed(3)}
              </p>

              <p>
                Loyalty Discount: - OMR {discountAmount.toFixed(3)}
              </p>

              <h3>
                Total: OMR {finalPrice.toFixed(3)}
              </h3>

              <p>Payment: {paymentMethod}</p>
            </div>
          )}

          {error && <p className="error-message">{error}</p>}
          {success && <p className="success-message">{success}</p>}

          <button
            type="submit"
            className="confirm-booking-button"
            disabled={!selectedStyle}
          >
            Confirm Appointment
          </button>

        </form>
      </div>
    </div>
  );
}

export default Booking;
