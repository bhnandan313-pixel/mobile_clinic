/**
 * Map controller managing the Leaflet lifecycle, OSRM road routing, and clean redraws.
 */
const MapManager = {
    map: null,
    routeLayerGroup: null,
    vanPalette: ['#0284c7', '#0d9488', '#d97706', '#7c3aed', '#e11d48'],

    init() {
        this.map = L.map('map', {
            center: [14.5204, 75.7224],
            zoom: 7,
            zoomControl: false
        });

        // Clean Dark Basemap without CARTO watermark (Google Maps with Esri fallback)
        if (window.google && window.L && L.gridLayer && typeof L.gridLayer.googleMutant === 'function') {
            L.gridLayer.googleMutant({
                type: 'roadmap',
                maxZoom: 20,
                styles: [
                    { elementType: 'geometry', stylers: [{ color: '#161b22' }] },
                    { elementType: 'labels.text.stroke', stylers: [{ color: '#161b22' }] },
                    { elementType: 'labels.text.fill', stylers: [{ color: '#8b949e' }] },
                    { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#00f0ff' }] },
                    { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#58a6ff' }] },
                    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#21262d' }] },
                    { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#0d1117' }] },
                    { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#30363d' }] },
                    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0a0d12' }] }
                ]
            }).addTo(this.map);
        } else {
            L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
                attribution: '&copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
                maxZoom: 16
            }).addTo(this.map);
        }

        this.routeLayerGroup = L.layerGroup().addTo(this.map);
    },

    clearRoutes() {
        if (this.routeLayerGroup) {
            this.routeLayerGroup.clearLayers();
        }
    },

    // Note: Converted to async to await OSRM network calls
    async renderSimulation(routes, reachRadiusKm) {
        this.clearRoutes();
        const bounds = L.latLngBounds();

        // Process all van routes concurrently
        await Promise.all(routes.map(async (van, idx) => {
            const color = this.vanPalette[idx % this.vanPalette.length];
            const rawLatLngs = [];
            
            // 1. Draw the static nodes and coverage circles immediately
            van.stops.forEach((stop, seq) => {
                const coord = [stop.lat, stop.lon];
                rawLatLngs.push(coord);
                bounds.extend(coord);

                L.circle(coord, {
                    radius: reachRadiusKm * 1000, 
                    color: color,
                    weight: 1,
                    fillColor: color,
                    fillOpacity: 0.08,
                    dashArray: '3, 6'
                }).addTo(this.routeLayerGroup);

                L.circleMarker(coord, {
                    radius: 5,
                    color: color,
                    weight: 2,
                    fillColor: '#0a0d12',
                    fillOpacity: 1
                })
                .bindTooltip(`Van ${van.van_id} | Stop ${seq + 1}: ${stop.name || 'Village ' + stop.id}`, {
                    className: 'map-tooltip',
                    direction: 'top'
                })
                .addTo(this.routeLayerGroup);
            });

            // 2. Query OSRM for actual road geometries
            if (van.stops.length > 1) {
                // OSRM strictly requires Longitude,Latitude format
                const coordsString = van.stops.map(s => `${s.lon},${s.lat}`).join(';');
                const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${coordsString}?overview=full&geometries=geojson`;

                try {
                    const response = await fetch(osrmUrl);
                    const data = await response.json();

                    if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
                        // Translate OSRM GeoJSON [lon, lat] back to Leaflet [lat, lon]
                        const roadCoords = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
                        L.polyline(roadCoords, {
                            color: color,
                            weight: 3,
                            opacity: 0.9,
                            smoothFactor: 1
                        }).addTo(this.routeLayerGroup);
                    } else {
                        throw new Error("OSRM route not found");
                    }
                } catch (err) {
                    console.warn(`OSRM failed for Van ${van.van_id}. Falling back to straight lines.`, err);
                    // Fallback to Euclidean straight lines if rural roads don't exist in OSM or network offline
                    L.polyline(rawLatLngs, {
                        color: color,
                        weight: 2,
                        opacity: 0.85,
                        dashArray: '5, 5'
                    }).addTo(this.routeLayerGroup);
                }
            }
        }));

        if (bounds.isValid()) {
            this.map.fitBounds(bounds, { padding: [50, 50] });
        }
    }
};