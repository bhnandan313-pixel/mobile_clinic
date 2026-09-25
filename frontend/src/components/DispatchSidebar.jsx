import React from 'react';
import { 
  Truck, 
  Clock, 
  MapPin, 
  Compass, 
  Play, 
  Save, 
  Terminal, 
  CheckCircle2, 
  Sliders, 
  RotateCcw,
  Sparkles 
} from 'lucide-react';

const VAN_PALETTE = ['#0284c7', '#0d9488', '#d97706', '#7c3aed', '#e11d48'];

export default function DispatchSidebar({
  timeLimit,
  setTimeLimit,
  vanCount,
  setVanCount,
  stopsPerVan,
  setStopsPerVan,
  targetPopulation,
  setTargetPopulation,
  onDeploy,
  onSavePlan,
  isOptimizing,
  isSaving,
  statusLog,
  hasSimulation
}) {
  const reachKm = ((timeLimit / 60) * 25 / 1.4).toFixed(1);

  const applyPreset = (presetTime, presetVans, presetStops, presetPop = null) => {
    setTimeLimit(presetTime);
    setVanCount(presetVans);
    setStopsPerVan(presetStops);
    if (presetPop !== null) {
      setTargetPopulation(presetPop);
    }
  };

  return (
    <aside className="sidebar-panel">
      <div className="sidebar-section-header">
        <Sliders size={16} className="section-icon" />
        <span className="section-title">DISPATCH PARAMETERS</span>
      </div>

      {/* Quick Presets */}
      <div className="preset-row">
        <button 
          className="preset-btn"
          onClick={() => applyPreset(60, 3, 5, '')}
        >
          <Sparkles size={12} />
          <span>Standard (3V/60m)</span>
        </button>
        <button 
          className="preset-btn"
          onClick={() => applyPreset(90, 5, 6, 800000)}
        >
          <span>Goal: 800k Reach</span>
        </button>
      </div>

      {/* Target Population Optimization Goal */}
      <div className="control-card">
        <div className="control-label-row">
          <label className="control-label">
            <Compass size={14} />
            <span>Target Population to Reach</span>
          </label>
          <span className="control-badge cyan">
            {targetPopulation ? `${Number(targetPopulation).toLocaleString()} People` : 'Max Capacity'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
          <input
            type="number"
            placeholder="e.g. 500000 (Optional Goal)"
            value={targetPopulation}
            onChange={(e) => setTargetPopulation(e.target.value)}
            className="custom-input"
            style={{ width: '100%', fontSize: '0.8rem', padding: '6px 10px' }}
          />
          {targetPopulation && (
            <button
              onClick={() => setTargetPopulation('')}
              className="preset-btn"
              style={{ padding: '4px 8px', fontSize: '0.65rem' }}
              title="Clear Target"
            >
              Clear
            </button>
          )}
        </div>
        <div className="preset-row" style={{ marginTop: '6px', gap: '4px' }}>
          {[250000, 500000, 800000].map((pop) => (
            <button
              key={pop}
              className={`preset-btn ${targetPopulation == pop ? 'active' : ''}`}
              style={{ fontSize: '0.65rem', padding: '3px 6px' }}
              onClick={() => setTargetPopulation(pop)}
            >
              {(pop / 1000).toFixed(0)}k
            </button>
          ))}
        </div>
        <div className="sub-helper">Vans will dynamically route to fulfill this population quota.</div>
      </div>

      {/* Travel Time Constraint */}
      <div className="control-card">
        <div className="control-label-row">
          <label className="control-label">
            <Clock size={14} />
            <span>Travel-Time Limit</span>
          </label>
          <span className="control-badge cyan">{timeLimit} min ({reachKm} km)</span>
        </div>

        <div className="segmented-group">
          {[30, 60, 90].map((t) => (
            <button
              key={t}
              className={`segment-btn ${timeLimit === t ? 'active' : ''}`}
              onClick={() => setTimeLimit(t)}
            >
              {t}m
            </button>
          ))}
        </div>
      </div>

      {/* Van Count Slider */}
      <div className="control-card">
        <div className="control-label-row">
          <label className="control-label">
            <Truck size={14} />
            <span>Active Mobile Vans</span>
          </label>
          <span className="control-badge">{vanCount} Units</span>
        </div>

        <div className="slider-wrapper">
          <input
            type="range"
            min="1"
            max="5"
            step="1"
            value={vanCount}
            onChange={(e) => setVanCount(parseInt(e.target.value))}
            className="modern-range"
          />
        </div>

        {/* Van Palette Dots */}
        <div className="van-dots-row">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className={`van-dot ${i < vanCount ? 'active' : 'inactive'}`}
              style={{ backgroundColor: i < vanCount ? VAN_PALETTE[i] : 'rgba(255,255,255,0.1)' }}
              title={`Van ${i}`}
            />
          ))}
        </div>
      </div>

      {/* Stops per Van */}
      <div className="control-card">
        <div className="control-label-row">
          <label className="control-label">
            <MapPin size={14} />
            <span>Outpost Stops / Van</span>
          </label>
          <span className="control-badge">{stopsPerVan} Days</span>
        </div>

        <div className="slider-wrapper">
          <input
            type="range"
            min="3"
            max="6"
            step="1"
            value={stopsPerVan}
            onChange={(e) => setStopsPerVan(parseInt(e.target.value))}
            className="modern-range"
          />
        </div>
        <div className="sub-helper">Mon &ndash; {['Wed', 'Thu', 'Fri', 'Sat'][stopsPerVan - 3]} Schedule</div>
      </div>

      {/* Fixed Transit Physics */}
      <div className="physics-box">
        <div className="physics-title">
          <Compass size={13} />
          <span>Operations Research Constraints</span>
        </div>
        <div className="physics-val">25 km/h &bull; 1.4&times; Rural Terrain Penalty</div>
      </div>

      {/* Action Buttons */}
      <div className="sidebar-actions">
        <button
          className="btn btn-primary deploy-btn"
          disabled={isOptimizing}
          onClick={onDeploy}
        >
          <Play size={16} fill="currentColor" />
          <span>{isOptimizing ? 'COMPUTING VRP ON RAM...' : 'DEPLOY CLINIC FLEET'}</span>
        </button>

        <button
          className="btn btn-secondary save-btn"
          disabled={!hasSimulation || isSaving}
          onClick={onSavePlan}
        >
          <Save size={15} />
          <span>{isSaving ? 'PERSISTING SQL...' : 'SAVE CONFIGURATION'}</span>
        </button>
      </div>

      {/* Terminal Log Output */}
      <div className="terminal-box">
        <div className="terminal-header">
          <Terminal size={12} />
          <span>SYSTEM DISPATCH CONSOLE</span>
        </div>
        <div className="terminal-body">
          <div className="terminal-line">{statusLog || '> System idle. Ready for dispatch parameters.'}</div>
        </div>
      </div>
    </aside>
  );
}
