import { useEffect, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Icon } from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

const nepalCenter = [28.3949, 84.124];

const defaultMarkerIcon = new Icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const ClickHandler = ({ onSelect }) => {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      onSelect({ lat, lng });
    },
  });
  return null;
};

const RecenterMap = ({ center }) => {
  const map = useMap();

  useEffect(() => {
    if (Array.isArray(center) && center.length === 2) {
      map.setView(center, 13, { animate: true });
    }
  }, [center, map]);

  return null;
};

const LocationMapPicker = ({ value, onChange }) => {
  const [mapCenter, setMapCenter] = useState(value ? [value.lat, value.lng] : nepalCenter);
  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  useEffect(() => {
    if (value && Number.isFinite(value.lat) && Number.isFinite(value.lng)) {
      setMapCenter([value.lat, value.lng]);
    }
  }, [value]);

  const handleUseMyLocation = () => {
    setGeoError('');

    if (!navigator.geolocation) {
      setGeoError('Geolocation not supported');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        onChange(nextLocation);
        setMapCenter([nextLocation.lat, nextLocation.lng]);
        setIsLocating(false);
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setGeoError('Location access denied');
        } else {
          setGeoError('Unable to get location');
        }
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const center = value ? [value.lat, value.lng] : nepalCenter;

  return (
    <div>
      <button
        type="button"
        onClick={handleUseMyLocation}
        disabled={isLocating}
        className="btn-outline"
        style={{ width: '100%', marginBottom: '10px', opacity: isLocating ? 0.75 : 1 }}
      >
        {isLocating ? 'Getting your location...' : '📍 Use My Location'}
      </button>

      {geoError && (
        <div style={{ marginBottom: '10px', color: '#b91c1c', fontSize: '0.85rem' }}>
          {geoError}
        </div>
      )}

      <div style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--glass-border)' }}>
        <MapContainer center={center} zoom={7} style={{ height: '300px', width: '100%' }} scrollWheelZoom>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <RecenterMap center={mapCenter} />
          <ClickHandler onSelect={onChange} />
          {value && <Marker position={[value.lat, value.lng]} icon={defaultMarkerIcon} />}
        </MapContainer>
      </div>
    </div>
  );
};

export default LocationMapPicker;
