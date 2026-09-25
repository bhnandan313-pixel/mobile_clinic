import React from 'react';
import { Building2, Navigation2, Users2, Sparkles, TrendingUp } from 'lucide-react';

export default function ImpactHUD({ impact, vanCount, stopsPerVan }) {
  const coverage = impact ? impact.coverage_percentage : null;
  const population = impact ? impact.newly_covered_population : null;

  return (
    <div className="hud-overlay">
      <div className="hud-card">
        <div className="hud-header">
          <Building2 size={15} className="hud-icon muted" />
          <span className="hud-label">HOSPITAL BASELINE</span>
        </div>
        <div className="hud-body">
          <span className="hud-value">29.0%</span>
        </div>
        <span className="hud-sub">Continuous Facility Access</span>
      </div>

      <div className="hud-card highlight">
        <div className="hud-header">
          <Navigation2 size={15} className="hud-icon cyan" />
          <span className="hud-label">EPISODIC REACH</span>
          {coverage && (
            <span className="hud-badge cyan">
              <TrendingUp size={11} />
              +{coverage}%
            </span>
          )}
        </div>
        <div className="hud-body">
          <span className="hud-value cyan">
            {coverage !== null ? `${coverage}%` : '--%'}
          </span>
        </div>
        <span className="hud-sub">Weekly Clinic Coverage</span>
      </div>

      <div className="hud-card">
        <div className="hud-header">
          <Users2 size={15} className="hud-icon emerald" />
          <span className="hud-label">POPULATION SERVED</span>
          {impact?.target_population && (
            <span 
              className={`hud-badge ${impact.target_met ? 'emerald' : 'amber'}`}
              style={{
                background: impact.target_met ? 'rgba(16, 185, 129, 0.15)' : 'rgba(217, 119, 6, 0.15)',
                color: impact.target_met ? '#10b981' : '#f59e0b',
                border: `1px solid ${impact.target_met ? 'rgba(16, 185, 129, 0.3)' : 'rgba(217, 119, 6, 0.3)'}`,
                fontSize: '0.62rem',
                padding: '1px 6px',
                borderRadius: '4px',
                fontWeight: 700
              }}
            >
              {impact.target_met ? 'GOAL MET' : 'CAPACITY REACHED'}
            </span>
          )}
        </div>
        <div className="hud-body">
          <span className="hud-value emerald">
            {population !== null ? population.toLocaleString() : '--'}
          </span>
        </div>
        <span className="hud-sub">
          {impact?.target_population 
            ? `Goal: ${impact.target_population.toLocaleString()} individuals` 
            : 'Newly Reached Individuals'}
        </span>
      </div>

      {coverage && (
        <div className="hud-card extra">
          <div className="hud-header">
            <Sparkles size={15} className="hud-icon amber" />
            <span className="hud-label">FLEET PRODUCTIVITY</span>
          </div>
          <div className="hud-body">
            <span className="hud-value amber">
              {Math.round((population || 0) / (vanCount || 1)).toLocaleString()}
            </span>
          </div>
          <span className="hud-sub">Patients Reached / Van</span>
        </div>
      )}
    </div>
  );
}
