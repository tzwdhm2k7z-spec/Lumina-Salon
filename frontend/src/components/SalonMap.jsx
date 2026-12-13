
import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  CircleMarker,
  useMap
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

// Ghul, Al Hamra, Al Dakhiliyah, Oman
const SALON_LOCATION = [23.14785, 57.20775];

const MoveToVisitor = ({ location }) => {
  const map = useMap();

  useEffect(() => {
    if (location) {
      map.setView([location.lat, location.lng], 14);
    }
  }, [location, map]);

  return null;
};

const SalonMap = ({ location }) => {
  return (
    <MapContainer
      center={SALON_LOCATION}
      zoom={14}
      style={{ height: "450px", width: "100%" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {/* Lumina Salon marker */}
      <Marker position={SALON_LOCATION}>
        <Popup>
          <strong>Lumina Salon & Spa LLC</strong>
          <br />
          Ghul, Al Hamra
          <br />
          Al Dakhiliyah, Oman
        </Popup>
      </Marker>

      {/* Customer current location */}
      {location && (
        <CircleMarker
          center={[location.lat, location.lng]}
          radius={10}
          pathOptions={{ color: "red" }}
        >
          <Popup>You are here</Popup>
        </CircleMarker>
      )}

      {/* Move map to customer */}
      <MoveToVisitor location={location} />
    </MapContainer>
  );
};

export default SalonMap;
