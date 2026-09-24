/**
 * Network layer for optimization and persistence endpoints.
 */
const API = {
    async optimize(params) {
        const response = await fetch('/api/optimize', {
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
        const response = await fetch('/api/save_plan', {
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
    }
};