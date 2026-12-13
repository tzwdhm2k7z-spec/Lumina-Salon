
import { useState } from "react";
import SalonMap from "../../components/SalonMap";
import getLocation from "../../utils/geolocation";
import "./Location.css";

function Location() {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState("");

  const findMe = async () => {
    try {
      setError("");

      const position = await getLocation();

      setLocation(position);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="location-page">
      <div className="location-header">
        <h1>Find Our Salon</h1>
        <p>
          Visit Lumina Salon & Spa LLC in Ghul, Al Hamra, Oman.
        </p>
      </div>

      <button className="find-location-button" onClick={findMe}>
        Find My Location
      </button>

      {error && (
        <div className="location-error">
          Error: {error}
        </div>
      )}

      {location && (
        <div className="location-success">
          Your location:
          Latitude: {location.lat.toFixed(4)},
          Longitude: {location.lng.toFixed(4)}
        </div>
      )}

      <div className="salon-address">
        <h2>Lumina Salon & Spa LLC</h2>
        <p>Ghul, Al Hamra, Al Dakhiliyah, Oman</p>
      </div>

      <SalonMap location={location} />
    </div>
  );
}

export default Location;
