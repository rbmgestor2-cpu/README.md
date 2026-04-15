import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Stop } from '../types';
import { Layers, Crosshair } from 'lucide-react';

// Fix for default marker icons in Leaflet with React
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

interface MapViewProps {
  stops: Stop[];
  activeStopId?: string;
  userLocation?: { lat: number; lng: number } | null;
  onStopClick?: (stopId: string) => void;
  onLocate?: () => void;
  onRouteUpdate?: (summary: { distance: number; duration: number }) => void;
}

function ChangeView({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, zoom);
    }
  }, [center, zoom, map]);
  return null;
}

export default function MapView({ stops, activeStopId, userLocation, onStopClick, onLocate, onRouteUpdate }: MapViewProps) {
  const [center, setCenter] = useState<[number, number]>([-23.5505, -46.6333]); // Default to São Paulo
  const [zoom, setZoom] = useState(13);
  const [mapType, setMapType] = useState<'streets' | 'satellite'>('streets');

  useEffect(() => {
    if (stops.length > 0) {
      const last = stops[stops.length - 1].location; 
      setCenter([last.lat, last.lng]);
    } else if (userLocation) {
      setCenter([userLocation.lat, userLocation.lng]);
    }
  }, [stops.length, userLocation]);

  const [routeData, setRouteData] = useState<[number, number][]>([]);

  useEffect(() => {
    const fetchRoute = async () => {
      if (stops.length < 2) {
        setRouteData([]);
        return;
      }

      const sortedStops = [...stops].sort((a, b) => a.order - b.order);
      
      // Build coordinates string. Include user location as the starting point if available.
      let points = sortedStops.map(s => `${s.location.lng},${s.location.lat}`);
      
      if (userLocation) {
        points = [`${userLocation.lng},${userLocation.lat}`, ...points];
      }
      
      const coords = points.join(';');
      
      try {
        // Use 'route' for following the specific order, but ensure it's the 'fastest' or 'shortest'
        // OSRM public server defaults to 'fastest'. 
        // If we want to optimize the ORDER, we should use 'trip' service.
        // For now, we follow the user's order but ensure high quality geometry.
        const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=true&continue_straight=true`;
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.code === 'Ok' && data.routes && data.routes[0]) {
          const route = data.routes[0];
          const coordinates = route.geometry.coordinates;
          const polyline = coordinates.map((coord: [number, number]) => [coord[1], coord[0]] as [number, number]);
          setRouteData(polyline);
          
          onRouteUpdate?.({
            distance: route.distance / 1000,
            duration: route.duration / 60
          });
        } else {
          // Fallback to straight lines if OSRM fails
          const fallbackPoints: [number, number][] = [];
          if (userLocation) fallbackPoints.push([userLocation.lat, userLocation.lng]);
          sortedStops.forEach(s => fallbackPoints.push([s.location.lat, s.location.lng]));
          setRouteData(fallbackPoints);
        }
      } catch (error) {
        console.error("Error fetching route:", error);
        const fallbackPoints: [number, number][] = [];
        if (userLocation) fallbackPoints.push([userLocation.lat, userLocation.lng]);
        sortedStops.forEach(s => fallbackPoints.push([s.location.lat, s.location.lng]));
        setRouteData(fallbackPoints);
      }
    };

    fetchRoute();
  }, [stops, onRouteUpdate]);

  return (
    <div className="h-full w-full relative">
      <MapContainer
        center={center}
        zoom={zoom}
        zoomControl={false}
        scrollWheelZoom={true}
        className="h-full w-full z-0"
      >
        {mapType === 'streets' ? (
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          />
        ) : (
          <TileLayer
            attribution='&copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />
        )}
        <ChangeView center={center} zoom={zoom} />
        
        {userLocation && (
          <Marker 
            position={[userLocation.lat, userLocation.lng]}
            icon={new L.DivIcon({
              className: 'user-location-icon',
              html: `<div class="w-4 h-4 bg-orange-500 rounded-full border-2 border-white shadow-lg animate-pulse"></div>`,
              iconSize: [16, 16],
              iconAnchor: [8, 8]
            })}
          />
        )}
        
        {stops.map((stop) => (
          <Marker
            key={stop.id}
            position={[stop.location.lat, stop.location.lng]}
            eventHandlers={{
              click: () => onStopClick?.(stop.id),
            }}
            icon={new L.DivIcon({
              className: 'custom-div-icon',
              html: `
                <div class="relative flex items-center justify-center">
                  ${stop.id === activeStopId 
                    ? `
                    <div class="bg-orange-600 text-white px-2 py-1 rounded-lg flex items-center gap-1 shadow-lg font-bold text-sm animate-bounce">
                      <span>${stop.order + 1}</span>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                      <div class="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-orange-600 rotate-45"></div>
                    </div>
                    `
                    : `
                    <div class="flex items-center gap-0.5 ${stop.status === 'completed' ? 'text-zinc-400' : 'text-zinc-600'} font-bold text-xs bg-white/80 px-1 rounded">
                      <span>${stop.order + 1}</span>
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </div>
                    `
                  }
                </div>
              `,
              iconSize: stop.id === activeStopId ? [40, 30] : [30, 20],
              iconAnchor: stop.id === activeStopId ? [20, 30] : [15, 10],
            })}
          >
            <Popup>
              <div className="p-1">
                <h3 className="font-bold text-sm">{stop.location.address}</h3>
                <p className="text-xs mt-1 capitalize">{stop.status}</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {routeData.length > 1 && (
          <Polyline
            positions={routeData}
            color="#f97316"
            weight={4}
            opacity={0.7}
          />
        )}
      </MapContainer>

      {/* Floating Map Controls */}
      <div className="absolute right-4 top-24 z-10 flex flex-col gap-3">
        <button 
          onClick={() => setMapType(prev => prev === 'streets' ? 'satellite' : 'streets')}
          className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center text-zinc-600 hover:bg-zinc-50 active:scale-95 transition-all"
          title="Alternar Camadas"
        >
          <Layers size={24} />
        </button>
        <button 
          onClick={() => {
            if (userLocation) {
              setCenter([userLocation.lat, userLocation.lng]);
              setZoom(16);
            }
            onLocate?.();
          }}
          className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center text-orange-600 hover:bg-zinc-50 active:scale-95 transition-all"
          title="Minha Localização"
        >
          <Crosshair size={24} />
        </button>
      </div>
    </div>
  );
}

