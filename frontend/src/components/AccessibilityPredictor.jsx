import React, { useState } from 'react';
import { 
  BrainCircuit, 
  Activity, 
  MapPin, 
  Clock, 
  UserCheck, 
  Bed, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  Info,
  ArrowRight
} from 'lucide-react';
import { predictAccessibility } from '../services/api';

export default function AccessibilityPredictor() {
  const [distance, setDistance] = useState(25.5);
  const [travelTime, setTravelTime] = useState(120);
  const [doctors, setDoctors] = useState(2);
  const [beds, setBeds] = useState(10);

  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handlePredict = async (e) => {
    if (e) e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await predictAccessibility({
        distance_to_hospital: parseFloat(distance),
        travel_time: parseFloat(travelTime),
        doctors: parseFloat(doctors),
        beds: parseFloat(beds)
      });
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const applyPreset = (d, t, docs, b) => {
    setDistance(d);
    setTravelTime(t);
    setDoctors(docs);
    setBeds(b);
  };

  const getCategoryTheme = (category) => {
    switch (category) {
      case 'Critical':
        return {
          color: '#ff0055',
          bg: 'rgba(255, 0, 85, 0.12)',
          border: 'rgba(255, 0, 85, 0.35)',
          desc: 'Immediate emergency intervention and dedicated outpost clinic required.',
        };
      case 'High Risk':
        return {
          color: '#ff8c00',
          bg: 'rgba(255, 140, 0, 0.12)',
          border: 'rgba(255, 140, 0, 0.35)',
          desc: 'High vulnerability score. Scheduled bi-weekly mobile clinic visits advised.',
        };
      case 'Moderate':
        return {
          color: '#ffe600',
          bg: 'rgba(255, 230, 0, 0.12)',
          border: 'rgba(255, 230, 0, 0.35)',
          desc: 'Adequate transit access, but bed or specialist capacity is constrained.',
        };
      default:
        return {
          color: '#00ff66',
          bg: 'rgba(0, 255, 102, 0.12)',
          border: 'rgba(0, 255, 102, 0.35)',
          desc: 'Strong baseline access. Village operates above self-sufficiency threshold.',
        };
    }
  };

  return (
    <div className="predictor-page">
      <div className="predictor-header-section">
        <div className="predictor-title-row">
          <div className="icon-badge">
            <BrainCircuit size={20} className="icon-pulse" />
          </div>
          <div>
            <h2 className="section-heading">AI Healthcare Accessibility Predictor</h2>
            <p className="section-subheading">
              Trained RandomForestRegressor assessing healthcare isolation and vulnerability factors.
            </p>
          </div>
        </div>

        {/* Quick Presets */}
        <div className="preset-chip-list">
          <span className="preset-label">Test Benchmarks:</span>
          <button
            className="chip-btn"
            onClick={() => applyPreset(12.0, 35, 6, 45)}
          >
            Semi-Urban Suburb
          </button>
          <button
            className="chip-btn"
            onClick={() => applyPreset(25.5, 120, 2, 10)}
          >
            Moderate Rural Hamlet
          </button>
          <button
            className="chip-btn danger"
            onClick={() => applyPreset(58.0, 220, 0, 0)}
          >
            Isolated Remote Border
          </button>
        </div>
      </div>

      <div className="predictor-layout">
        {/* Left Inputs */}
        <form className="glass-panel input-card" onSubmit={handlePredict}>
          <h3 className="card-heading">CLINICAL & TRANSIT METRICS</h3>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="distInput">
                <MapPin size={14} />
                <span>Hospital Distance (km)</span>
              </label>
              <input
                id="distInput"
                type="number"
                step="0.1"
                min="0"
                value={distance}
                onChange={(e) => setDistance(e.target.value)}
                required
                className="custom-input"
              />
              <span className="input-helper">Road distance to nearest secondary facility</span>
            </div>

            <div className="form-group">
              <label htmlFor="timeInput">
                <Clock size={14} />
                <span>Average Travel Time (min)</span>
              </label>
              <input
                id="timeInput"
                type="number"
                step="1"
                min="0"
                value={travelTime}
                onChange={(e) => setTravelTime(e.target.value)}
                required
                className="custom-input"
              />
              <span className="input-helper">Transit duration under terrain conditions</span>
            </div>

            <div className="form-group">
              <label htmlFor="docInput">
                <UserCheck size={14} />
                <span>Doctors Count</span>
              </label>
              <input
                id="docInput"
                type="number"
                step="1"
                min="0"
                value={doctors}
                onChange={(e) => setDoctors(e.target.value)}
                required
                className="custom-input"
              />
              <span className="input-helper">Full-time physicians assigned to zone</span>
            </div>

            <div className="form-group">
              <label htmlFor="bedInput">
                <Bed size={14} />
                <span>Beds Available</span>
              </label>
              <input
                id="bedInput"
                type="number"
                step="1"
                min="0"
                value={beds}
                onChange={(e) => setBeds(e.target.value)}
                required
                className="custom-input"
              />
              <span className="input-helper">Operational emergency and in-patient capacity</span>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary predict-submit-btn"
            disabled={isLoading}
          >
            <Sparkles size={16} />
            <span>{isLoading ? 'RUNNING RANDOM FOREST INFERENCE...' : 'EVALUATE ACCESSIBILITY'}</span>
          </button>
        </form>

        {/* Right Output Panel */}
        <div className="glass-panel result-card">
          <h3 className="card-heading">PREDICTIVE EVALUATION</h3>

          {error && (
            <div className="alert-error">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {!result && !error && !isLoading && (
            <div className="placeholder-state">
              <Activity size={36} className="placeholder-icon" />
              <p>Enter the 4 regional parameters and click <strong>Evaluate Accessibility</strong> to trigger model inference.</p>
            </div>
          )}

          {isLoading && (
            <div className="loading-state">
              <div className="loading-spinner"></div>
              <span>Computing Random Forest regression on RAM...</span>
            </div>
          )}

          {result && !isLoading && (
            <div className="result-content">
              {/* Score Display Arc */}
              <div className="score-hero">
                <div className="score-ring-wrapper">
                  <svg className="score-svg" viewBox="0 0 120 120">
                    <circle
                      cx="60"
                      cy="60"
                      r="50"
                      className="score-bg-ring"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="50"
                      className="score-val-ring"
                      style={{
                        stroke: getCategoryTheme(result.category).color,
                        strokeDasharray: 314,
                        strokeDashoffset: 314 - (314 * Math.min(100, Math.max(0, result.accessibility_score))) / 100,
                      }}
                    />
                  </svg>
                  <div className="score-inner">
                    <span className="score-num">{result.accessibility_score}</span>
                    <span className="score-max">/ 100</span>
                  </div>
                </div>

                <div className="category-meta">
                  <span className="category-label">CLASSIFICATION LEVEL</span>
                  <div
                    className="category-badge-lg"
                    style={{
                      backgroundColor: getCategoryTheme(result.category).bg,
                      color: getCategoryTheme(result.category).color,
                      borderColor: getCategoryTheme(result.category).border,
                    }}
                  >
                    {result.category}
                  </div>
                </div>
              </div>

              {/* Recommendation Card */}
              <div 
                className="recommendation-box"
                style={{
                  borderColor: getCategoryTheme(result.category).border,
                  backgroundColor: getCategoryTheme(result.category).bg,
                }}
              >
                <div className="rec-header">
                  <CheckCircle2 size={16} style={{ color: getCategoryTheme(result.category).color }} />
                  <strong style={{ color: getCategoryTheme(result.category).color }}>
                    Dispatch Directive
                  </strong>
                </div>
                <p className="rec-text">{getCategoryTheme(result.category).desc}</p>
              </div>

              {/* Feature Impact Summary */}
              <div className="feature-summary-list">
                <div className="feature-item">
                  <span className="feat-name">Hospital Reachability</span>
                  <span className="feat-val">{distance} km &bull; {travelTime} min</span>
                </div>
                <div className="feature-item">
                  <span className="feat-name">Clinical Capacity</span>
                  <span className="feat-val">{doctors} Doctors &bull; {beds} Beds</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
