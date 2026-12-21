
import { useEffect, useRef } from 'react';
import L, {
  type LatLngExpression,
  type Marker as LeafletMarker,
} from 'leaflet';

import {
  CircleMarker,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';

import { Link } from 'react-router-dom';

import 'leaflet/dist/leaflet.css';

import type { Property } from '../../services/mocks/properties';
import { getDemoLocation, jimmaCenter } from './demoLocations';

const etb = (value: number) =>
  new Intl.NumberFormat('en-ET', {
    style: 'currency',
    currency: 'ETB',
    maximumFractionDigits: 0,
  }).format(value);

function priceLabel(value: number) {
  return `ETB ${new Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 0,
  }).format(value)}`;
}

type MapViewportProps = {
  target: {
    center: LatLngExpression;
    zoom: number;
  };
};

function MapViewport({ target }: MapViewportProps) {
  const map = useMap();
  const isInitialTarget = useRef(true);

  useEffect(() => {
    if (isInitialTarget.current) {
      isInitialTarget.current = false;
      return;
    }

    map.flyTo(target.center, target.zoom, {
      duration: 0.55,
    });
  }, [map, target]);

  return null;
}

/**
 * Recalculate Leaflet dimensions whenever
 * the map becomes visible again.
 */
function MapSizeHandler({ view }: { view: 'map' | 'list' }) {
  const map = useMap();

  useEffect(() => {
    if (view !== 'map') return;

    const frame = requestAnimationFrame(() => {
      map.invalidateSize({ pan: false });
    });

    return () => cancelAnimationFrame(frame);
  }, [map, view]);

  return null;
}

function createPriceIcon(price: number, selected: boolean) {
  return L.divIcon({
    className: 'property-price-marker',
    html: `<span class="property-price-marker__pill${
      selected ? ' is-selected' : ''
    }">${priceLabel(price)}</span>`,
    iconSize: [96, 36],
    iconAnchor: [48, 18],
  });
}

export type MapProperty = {
  property: Property;
  latitude: number;
  longitude: number;
};

type PropertyMapProps = {
  properties: MapProperty[];
  selectedId: Property['id'] | null;
  onSelect: (propertyId: Property['id']) => void;
  target: {
    center: LatLngExpression;
    zoom: number;
  };
  tileRetryKey: number;
  onTilesLoaded: () => void;
  onTileError: () => void;
  userLocation: [number, number] | null;
  view: 'map' | 'list';
};

export default function PropertyMap({
  properties: mapProperties,
  selectedId,
  onSelect,
  target,
  tileRetryKey,
  onTilesLoaded,
  onTileError,
  userLocation,
  view,
}: PropertyMapProps) {
  const markerRefs = useRef(
    new Map<Property['id'], LeafletMarker>()
  );

  useEffect(() => {
    if (selectedId !== null) {
      markerRefs.current.get(selectedId)?.openPopup();
    }
  }, [selectedId]);

  return (
    <MapContainer
      center={jimmaCenter}
      zoom={13}
      scrollWheelZoom
      className="property-map-canvas"
      aria-label="Interactive property map of Jimma City, Ethiopia"
    >
      <MapViewport target={target} />

      <MapSizeHandler view={view} />

      <TileLayer
        key={tileRetryKey}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        eventHandlers={{
          load: onTilesLoaded,
          tileerror: onTileError,
        }}
      />

      {mapProperties.map(({ property, latitude, longitude }) => {
        const selected = property.id === selectedId;

        const position: [number, number] = [
          latitude,
          longitude,
        ];

        return (
          <Marker
            key={property.id}
            position={position}
            icon={createPriceIcon(property.price, selected)}
            eventHandlers={{
              click: () => onSelect(property.id),
            }}
            keyboard
            ref={(marker) => {
              if (marker) {
                markerRefs.current.set(property.id, marker);
              } else {
                markerRefs.current.delete(property.id);
              }
            }}
            title={`${etb(property.price)} per month · ${property.title}`}
          >
            <Popup>
              <article className="map-preview">
                <img src={property.image} alt="" />

                <div className="map-preview__body">
                  <strong>
                    {etb(property.price)}
                    <small> / month</small>
                  </strong>

                  <span>{property.title}</span>

                  <span className="map-preview__location">
                    {property.location}
                  </span>

                  <span className="map-preview__notice">
                    Approximate demo location, not the exact property address.
                  </span>

                  <Link to={`/properties/${property.id}`}>
                    View listing <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </article>
            </Popup>
          </Marker>
        );
      })}

      {userLocation && (
        <CircleMarker
          center={userLocation}
          radius={8}
          pathOptions={{
            color: '#fff',
            weight: 3,
            fillColor: '#3779d0',
            fillOpacity: 1,
          }}
        >
          <Popup>Your current location</Popup>
        </CircleMarker>
      )}
    </MapContainer>
  );
}

export function makeMapProperties(
  properties: Property[]
): MapProperty[] {
  return properties.flatMap((property) => {
    const location = getDemoLocation(property.id);

    if (!location) return [];

    return [
      {
        property,
        ...location,
      },
    ];
  });
}
