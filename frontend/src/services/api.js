/**
 * API service communicating with the Flask backend.
 */
const API_BASE = ''; // Uses Vite proxy in development, or same origin in production

export const optimizeClinics = async (params) => {
  const response = await fetch(`${API_BASE}/api/optimize`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Optimization failed (HTTP ${response.status})`);
  }

  return await response.json();
};

export const predictAccessibility = async (features) => {
  const response = await fetch(`${API_BASE}/api/predict-accessibility`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(features),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `ML Inference failed (HTTP ${response.status})`);
  }

  return await response.json();
};

export const saveSimulationPlan = async (planData) => {
  const response = await fetch(`${API_BASE}/api/save_plan`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(planData),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Save failed (HTTP ${response.status})`);
  }

  return await response.json();
};
