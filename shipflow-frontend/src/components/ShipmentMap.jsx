
import { useEffect, useMemo } from "react";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";

import L from "leaflet";

const createMarkerIcon = (color) =>
  L.divIcon({
    className: "shipflow-map-marker",
    html: `
      <div style="
        width: 20px;
        height: 20px;
        background: ${color};
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 2px 8px rgba(0,0,0,0.35);
      "></div>
    `,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    popupAnchor: [0, -12],
  });

const originIcon = createMarkerIcon("#0F4C45");
const currentIcon = createMarkerIcon("#FFB020");
const destinationIcon = createMarkerIcon("#EF4444");

// Convert different coordinate formats into Leaflet format
const toPosition = (location) => {
  if (!location) return null;

  let latitude =
    location.latitude ?? location.lat;

  let longitude =
    location.longitude ?? location.lng;

  // Support coordinates stored as [latitude, longitude]
  if (
    Array.isArray(location.coordinates) &&
    location.coordinates.length >= 2
  ) {
    [latitude, longitude] = location.coordinates;
  }

  if (
    latitude === null ||
    latitude === undefined ||
    longitude === null ||
    longitude === undefined ||
    latitude === "" ||
    longitude === ""
  ) {
    return null;
  }

  latitude = Number(latitude);
  longitude = Number(longitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  return [latitude, longitude];
};

// Automatically adjust map zoom
function FitBounds({ positions }) {
  const map = useMap();

  useEffect(() => {
    if (!positions.length) return;

    if (positions.length === 1) {
      map.setView(positions[0], 13);
    } else {
      map.fitBounds(positions, {
        padding: [40, 40],
        maxZoom: 13,
      });
    }
  }, [map, positions]);

  return null;
}

function ShipmentMap({
  origin,
  destination,
  currentLocation,
  trackingHistory = [],
}) {
  // Origin coordinates
  const originPosition = useMemo(
    () => toPosition(origin),
    [origin]
  );

  // Destination coordinates
  const destinationPosition = useMemo(
    () => toPosition(destination),
    [destination]
  );

  // Current GPS location
  const currentPosition = useMemo(
    () => toPosition(currentLocation),
    [currentLocation]
  );

  // Recorded GPS tracking points
  const historyPositions = useMemo(() => {
    return trackingHistory
      .map(toPosition)
      .filter(Boolean);
  }, [trackingHistory]);

  // Remove consecutive duplicate GPS points
  const routePositions = useMemo(() => {
    const points = [
      originPosition,
      ...historyPositions,
      currentPosition,
    ].filter(Boolean);

    return points.filter((point, index) => {
      if (index === 0) return true;

      const previous = points[index - 1];

      return (
        previous[0] !== point[0] ||
        previous[1] !== point[1]
      );
    });
  }, [
    originPosition,
    historyPositions,
    currentPosition,
  ]);

  // Include destination when calculating map boundaries
  const allPositions = useMemo(() => {
    return [
      ...routePositions,
      destinationPosition,
    ].filter(Boolean);
  }, [routePositions, destinationPosition]);

  const mapCenter = allPositions[0] || [
    20.5937,
    78.9629,
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-[#0A2623]/10 bg-white">
      {/* Map heading */}
      <div className="border-b border-[#0A2623]/10 px-5 py-4">
        <h3 className="text-lg font-bold text-[#0A2623]">
          Shipment Location
        </h3>

        <p className="mt-1 text-sm text-[#5B7470]">
          View the recorded GPS locations of your shipment.
        </p>
      </div>

      {/* Map */}
      {allPositions.length === 0 ? (
        <div className="flex h-80 flex-col items-center justify-center p-6 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#EDF5F1] text-[#0F4C45]">
            <span className="text-2xl">📍</span>
          </div>

          <h4 className="font-bold text-[#0A2623]">
            Location not available
          </h4>

          <p className="mt-2 max-w-sm text-sm text-[#5B7470]">
            GPS coordinates have not been recorded for this shipment yet.
            The map will display locations when coordinates become available.
          </p>
        </div>
      ) : (
        <MapContainer
          center={mapCenter}
          zoom={6}
          scrollWheelZoom={true}
          className="z-0 h-[400px] w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <FitBounds positions={allPositions} />

          {/* Origin marker */}
          {originPosition && (
            <Marker
              position={originPosition}
              icon={originIcon}
            >
              <Popup>
                <strong>Shipment Origin</strong>
                <br />
                Starting location
              </Popup>
            </Marker>
          )}

          {/* Recorded route */}
          {routePositions.length >= 2 && (
            <Polyline
              positions={routePositions}
              pathOptions={{
                color: "#0F4C45",
                weight: 5,
                opacity: 0.8,
                lineCap: "round",
                lineJoin: "round",
              }}
            />
          )}

          {/* Current location */}
          {currentPosition && (
            <Marker
              position={currentPosition}
              icon={currentIcon}
            >
              <Popup>
                <strong>Latest Shipment Location</strong>
                <br />
                {currentLocation?.location_description ||
                  "Current recorded GPS location"}
              </Popup>
            </Marker>
          )}

          {/* Destination marker */}
          {destinationPosition && (
            <Marker
              position={destinationPosition}
              icon={destinationIcon}
            >
              <Popup>
                <strong>Delivery Destination</strong>
                <br />
                Final destination
              </Popup>
            </Marker>
          )}
        </MapContainer>
      )}

      {/* Map legend */}
      <div className="flex flex-wrap gap-5 border-t border-[#0A2623]/10 px-5 py-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[#0F4C45]" />
          Origin
        </div>

        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-[#FFB020]" />
          Current Location
        </div>

        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-red-500" />
          Destination
        </div>
      </div>
    </div>
  );
}

export default ShipmentMap;
