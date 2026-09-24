/**
 * Network layer for optimization and persistence endpoints.
 */
const API = {
    getBaseUrl() {
        return (window.API_BASE_URL || '').replace(/\/$/, '');
    },

    async optimize(params) {
        const response = await fetch(`${this.getBaseUrl()}/api/optimize`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(params)
        });

        if (!response.ok) {
            const errorPayload = await response.json();
            throw new Error(errorPayload.error || `HTTP ${response.status}`);
        }

        return await response.json();
    },

    async savePlan(simulationPayload) {
        const response = await fetch(`${this.getBaseUrl()}/api/save_plan`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(simulationPayload)
        });

        if (!response.ok) {
            const errorPayload = await response.json();
            throw new Error(errorPayload.message || `HTTP ${response.status}`);
        }

        return await response.json();
    },

    async predictAccessibility(features) {
        const response = await fetch(`${this.getBaseUrl()}/api/predict-accessibility`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(features)
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || `HTTP ${response.status}`);
        }

        return data;
    }
};