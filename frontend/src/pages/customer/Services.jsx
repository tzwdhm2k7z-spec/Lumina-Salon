
import { useEffect, useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { Clock, ArrowLeft, Sparkles } from "lucide-react";
import API from "../../services/api";
import "./Services.css";

function getServiceImage(image) {
  if (!image) return "";

  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  if (image.startsWith("/uploads/")) {
    //return `http://localhost:5000${image}`;
      return `${import.meta.env.VITE_SERVER_URL || "http://localhost:5000"}${image}`;
  }

  return image.startsWith("/") ? image : `/${image}`;
}

function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const serviceId = searchParams.get("serviceId");
  const fromDashboard = searchParams.get("from") === "dashboard";

  const backText = fromDashboard
    ? "Back to Dashboard"
    : "Back to All Services";

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const response = await API.get("/services");
        setServices(response.data.services || []);
      } catch (err) {
        setError("Unable to load services. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchServices();
  }, []);

  const selectedService = services.find(
    (service) => service._id === serviceId
  );

  const handleViewService = (id) => {
    setSearchParams({
      serviceId: id,
      ...(fromDashboard ? { from: "dashboard" } : {})
    });
  };

  const handleBack = () => {
    if (fromDashboard) {
      navigate("/dashboard");
    } else {
      setSearchParams({});
      setError("");
    }
  };

  return (
    <div className="services-page">

      {loading ? (
        <p className="services-loading">Loading services...</p>
      ) : error ? (
        <p className="services-error">{error}</p>
      ) : (

        <>
          {selectedService ? (

            <div className="service-card">

              <button
                type="button"
                className="back-dashboard"
                onClick={handleBack}
              >
                <ArrowLeft size={16} />
                {backText}
              </button>

              {selectedService.image && (
                <img
                  src={getServiceImage(selectedService.image)}
                  alt={selectedService.name}
                  className="service-image"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}

              <span className="service-category">
                {selectedService.category}
              </span>

              <h1>{selectedService.name}</h1>

              <p className="service-description">
                {selectedService.description}
              </p>

              <p className="service-duration">
                <Clock size={15} />
                Duration: {selectedService.duration} minutes
              </p>

              <h2 className="service-price">
                OMR {Number(selectedService.price).toFixed(3)}
              </h2>

              <p className="service-availability">
                {selectedService.availability &&
                selectedService.status === "Active"
                  ? "✓ Available"
                  : "✕ Unavailable"}
              </p>

              {selectedService.availability &&
              selectedService.status === "Active" ? (

                <Link
                  to={`/booking?serviceId=${selectedService._id}`}
                  className="book-now-button"
                >
                  <Sparkles size={16} />
                  Book Now
                </Link>

              ) : null}

            </div>

          ) : (

            <>
              <div className="services-header">

                <div>
                  <h1>Our Services</h1>
                  <p>
                    Discover our beauty and relaxation services.
                  </p>
                </div>

                <Link
                  to="/dashboard"
                  className="back-dashboard"
                >
                  <ArrowLeft size={16} />
                  Back to Dashboard
                </Link>

              </div>

              {services.length === 0 ? (

                <p className="services-loading">
                  No services available at the moment.
                </p>

              ) : (

                <div className="services-grid">

                  {services.map((service) => (

                    <div
                      className="service-card"
                      key={service._id}
                    >

                      {service.image && (
                        <img
                          src={getServiceImage(service.image)}
                          alt={service.name}
                          className="service-image"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      )}

                      <span className="service-category">
                        {service.category}
                      </span>

                      <h2>{service.name}</h2>

                      <p className="service-description">
                        {service.description}
                      </p>

                      <p className="service-duration">
                        <Clock size={15} />
                        Duration: {service.duration} minutes
                      </p>

                      <h3 className="service-price">
                        OMR {Number(service.price).toFixed(3)}
                      </h3>

                      <p className="service-availability">
                        {service.availability &&
                        service.status === "Active"
                          ? "✓ Available"
                          : "✕ Unavailable"}
                      </p>

                      <button
                        type="button"
                        className="book-now-button"
                        disabled={
                          !service.availability ||
                          service.status !== "Active"
                        }
                        onClick={() =>
                          handleViewService(service._id)
                        }
                      >
                        View Service
                      </button>

                    </div>

                  ))}

                </div>

              )}

            </>
          )}

        </>

      )}

    </div>
  );
}

export default Services;
