import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Eye, Layers, Maximize2 } from 'lucide-react';

const VAN_COLORS = ['#00f2fe', '#f43f5e', '#10b981', '#f59e0b', '#a855f7'];

export default function MapComponent({ routes, reachRadiusKm, activeVanFilter, setActiveVanFilter }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);
  const tileLayerRef = useRef(null);
  const [currentZoom, setCurrentZoom] = useState(7);
  const [basemap, setBasemap] = useState('dark');

  // 1. Initialize Map once
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return; // Prevent double init

    const map = L.map(mapContainerRef.current, {
      center: [14.5204, 75.7224], // Karnataka / Southern India
      zoom: 7,
      zoomControl: false,
    });

    // Clean Dark Basemap without CARTO watermark
    const tileLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '&copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
        maxZoom: 16,
      }
    ).addTo(map);
    tileLayerRef.current = tileLayer;

    // Zoom control repositioned
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Dedicated vector layer group
    const layerGroup = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    layerGroupRef.current = layerGroup;

    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom());
    });

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // 2. Render routes and stops whenever routes, reachRadiusKm, or activeVanFilter change
  useEffect(() => {
    if (!mapInstanceRef.current || !layerGroupRef.current) return;

    const map = mapInstanceRef.current;
    const layerGroup = layerGroupRef.current;

    layerGroup.clearLayers();

    if (!routes || routes.length === 0) return;

    const bounds = L.latLngBounds();

    // Query OSRM road geometry for all vans concurrently
    Promise.all(
      routes.map(async (van, idx) => {
        if (activeVanFilter !== null && activeVanFilter !== van.van_id) {
          return;
        }

        const color = VAN_COLORS[idx % VAN_COLORS.length];
        const rawLatLngs = [];

        // 1. Draw stop markers and coverage circles
        van.stops.forEach((stop, seq) => {
          const coord = [stop.lat, stop.lon];
          rawLatLngs.push(coord);
          bounds.extend(coord);

          // Service radius circle
          L.circle(coord, {
            radius: (reachRadiusKm || 17.86) * 1000,
            color: color,
            weight: 1.5,
            fillColor: color,
            fillOpacity: 0.08,
            dashArray: '4, 8',
          }).addTo(layerGroup);

          // Stop circle node
          const marker = L.circleMarker(coord, {
            radius: 6,
            color: color,
            weight: 2.5,
            fillColor: '#0a0e17',
            fillOpacity: 1,
          });

          const stopName = stop.name || `Village #${stop.id}`;
          const popupContent = `
            <div style="font-family: 'Inter', sans-serif; padding: 4px;">
              <div style="display:flex; align-items:center; gap:6px; margin-bottom:4px;">
                <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${color};"></span>
                <strong style="color:${color}; font-size:12px; font-family:'Space Grotesk';">VAN ${van.van_id} &bull; STOP ${seq + 1}</strong>
              </div>
              <div style="font-size:13px; font-weight:600; color:#fff; margin-bottom:4px;">${stopName}</div>
              <div style="font-size:11px; color:#94a3b8; font-family:'JetBrains Mono';">
                Coord: ${stop.lat.toFixed(4)}, ${stop.lon.toFixed(4)}<br/>
                Coverage Radius: ${(reachRadiusKm || 17.86).toFixed(1)} km
              </div>
            </div>
          `;

          marker.bindPopup(popupContent);
          marker.bindTooltip(`Van ${van.van_id} | Stop ${seq + 1}: ${stopName}`, {
            direction: 'top',
            offset: [0, -6],
          });

          marker.addTo(layerGroup);
        });

        // 2. Fetch OSRM real road coordinates
        if (van.stops.length > 1) {
          const coordsString = van.stops.map((s) => `${s.lon},${s.lat}`).join(';');
          const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${coordsString}?overview=full&geometries=geojson`;

          try {
            const res = await fetch(osrmUrl);
            const data = await res.json();

            if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
              const roadCoords = data.routes[0].geometry.coordinates.map((c) => [c[1], c[0]]);
              L.polyline(roadCoords, {
                color: color,
                weight: 3.5,
                opacity: 0.95,
                smoothFactor: 1,
              }).addTo(layerGroup);
            } else {
              throw new Error('OSRM route not found');
            }
          } catch (err) {
            console.warn(`OSRM failed for Van ${van.van_id}. Using fallback Euclidean line:`, err);
            L.polyline(rawLatLngs, {
              color: color,
              weight: 2,
              opacity: 0.85,
              dashArray: '5, 5',
            }).addTo(layerGroup);
          }
        }
      })
    ).then(() => {
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: 12 });
      }
    });
  }, [routes, reachRadiusKm, activeVanFilter]);

  const switchBasemap = (type) => {
    if (!mapInstanceRef.current) return;
    if (tileLayerRef.current) {
      mapInstanceRef.current.removeLayer(tileLayerRef.current);
    }
    setBasemap(type);
    let layer;
    if (type === 'satellite') {
      layer = L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
        maxZoom: 20,
        attribution: '&copy; Google Maps Satellite',
      });
    } else if (type === 'google') {
      layer = L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        maxZoom: 20,
        attribution: '&copy; Google Maps',
      });
    } else {
      layer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: '&copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
          maxZoom: 16,
        }
      );
    }
    layer.addTo(mapInstanceRef.current);
    tileLayerRef.current = layer;
  };

  const fitAllBounds = () => {
    if (!mapInstanceRef.current || !routes || routes.length === 0) return;
    const bounds = L.latLngBounds();
    routes.forEach((van) => {
      van.stops.forEach((stop) => bounds.extend([stop.lat, stop.lon]));
    });
    if (bounds.isValid()) {
      mapInstanceRef.current.fitBounds(bounds, { padding: [60, 60] });
    }
  };

  return (
    <div className="map-wrapper">
      <div ref={mapContainerRef} className="map-element" />

      {/* Map Action Toolbar */}
      <div className="map-toolbar">
        {/* Basemap Switcher */}
        <div className="van-filters">
          <button
            className={`filter-btn ${basemap === 'dark' ? 'active' : ''}`}
            onClick={() => switchBasemap('dark')}
          >
            Clean Dark
          </button>
          <button
            className={`filter-btn ${basemap === 'google' ? 'active' : ''}`}
            onClick={() => switchBasemap('google')}
          >
            Google Maps
          </button>
          <button
            className={`filter-btn ${basemap === 'satellite' ? 'active' : ''}`}
            onClick={() => switchBasemap('satellite')}
          >
            Satellite
          </button>
        </div>

        {routes && routes.length > 0 && (
          <div className="van-filters">
            <button
              className={`filter-btn ${activeVanFilter === null ? 'active' : ''}`}
              onClick={() => setActiveVanFilter(null)}
            >
              All Vans
            </button>
            {routes.map((v, i) => (
              <button
                key={v.van_id}
                className={`filter-btn ${activeVanFilter === v.van_id ? 'active' : ''}`}
                style={{
                  borderColor: VAN_COLORS[i % VAN_COLORS.length],
                  color: activeVanFilter === v.van_id ? '#000' : VAN_COLORS[i % VAN_COLORS.length],
                  backgroundColor: activeVanFilter === v.van_id ? VAN_COLORS[i % VAN_COLORS.length] : 'transparent',
                }}
                onClick={() => setActiveVanFilter(activeVanFilter === v.van_id ? null : v.van_id)}
              >
                Van {v.van_id}
              </button>
            ))}
          </div>
        )}

        <button className="map-tool-btn" onClick={fitAllBounds} title="Recenter Map View">
          <Maximize2 size={15} />
          <span>Fit Extent</span>
        </button>
      </div>
    </div>
  );
}
