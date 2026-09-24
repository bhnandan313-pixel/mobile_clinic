/**
 * Map controller managing the Leaflet lifecycle and clean redraw sequence.
 */
const MapManager = {
    map: null,
    routeLayerGroup: null,
    vanPalette: ['#00f0ff', '#ff007f', '#00ff66', '#ffe600', '#a855f7'],

    init() {
        // Center on Karnataka / Southern India bounds by default
        this.map = L.map('map', {
            center: [14.5204, 75.7224],
            zoom: 7,
            zoomControl: false
        });

        // Initialize basemap: Google Maps if loaded, otherwise CartoDB Dark Matter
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
            // CartoDB Dark Matter tile layer
            L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
                attribution: '&copy; OpenStreetMap &copy; CARTO',
                subdomains: 'abcd',
                maxZoom: 19
            }).addTo(this.map);
        }

        // Dedicated layer group for hot-swapping simulated vectors
        this.routeLayerGroup = L.layerGroup().addTo(this.map);
    },

    clearRoutes() {
        if (this.routeLayerGroup) {
            this.routeLayerGroup.clearLayers();
        }
    },

    renderSimulation(routes, reachRadiusKm) {
        this.clearRoutes();

        const bounds = L.latLngBounds();

        routes.forEach((van, idx) => {
            const color = this.vanPalette[idx % this.vanPalette.length];
            const latLngs = [];

            van.stops.forEach((stop, seq) => {
                const coord = [stop.lat, stop.lon];
                latLngs.push(coord);
                bounds.extend(coord);

                // Service radius circle
                L.circle(coord, {
                    radius: reachRadiusKm * 1000, // Convert km to meters
                    color: color,
                    weight: 1,
                    fillColor: color,
                    fillOpacity: 0.08,
                    dashArray: '3, 6'
                }).addTo(this.routeLayerGroup);

                // Stop node marker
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

            // Route trajectory line
            if (latLngs.length > 1) {
                L.polyline(latLngs, {
                    color: color,
                    weight: 2,
                    opacity: 0.85,
                    smoothFactor: 1
                }).addTo(this.routeLayerGroup);
            }
        });

        if (bounds.isValid()) {
            this.map.fitBounds(bounds, { padding: [50, 50] });
        }
    }
};