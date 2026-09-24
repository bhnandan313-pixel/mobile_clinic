import React from 'react';
import { Activity, BrainCircuit, CalendarDays, MapPin, Cpu, ShieldCheck } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, simulationCount }) {
  return (
    <header className="navbar-container">
      <div className="navbar-left">
        <div className="brand-badge">
          <span className="pulse-dot"></span>
          <div className="brand-text">
            <span className="brand-title">PULSE_ROUTE</span>
            <span className="brand-subtitle">CLINIC_OPS // PS-4B</span>
          </div>
        </div>

        <div className="system-chip">
          <Cpu size={14} className="chip-icon" />
          <span className="chip-text">RAM-Compute (12,000 Villages)</span>
        </div>
      </div>

      <nav className="navbar-tabs">
        <button
          className={`nav-tab-btn ${activeTab === 'dispatcher' ? 'active' : ''}`}
          onClick={() => setActiveTab('dispatcher')}
        >
          <MapPin size={16} />
          <span>Fleet Dispatcher</span>
        </button>

        <button
          className={`nav-tab-btn ${activeTab === 'predictor' ? 'active' : ''}`}
          onClick={() => setActiveTab('predictor')}
        >
          <BrainCircuit size={16} />
          <span>AI Accessibility Predictor</span>
          <span className="ml-pill">ML</span>
        </button>

        <button
          className={`nav-tab-btn ${activeTab === 'schedule' ? 'active' : ''}`}
          onClick={() => setActiveTab('schedule')}
        >
          <CalendarDays size={16} />
          <span>Weekly Routing Matrix</span>
          {simulationCount > 0 && <span className="count-pill">{simulationCount}</span>}
        </button>
      </nav>

      <div className="navbar-right">
        <div className="security-tag">
          <ShieldCheck size={14} className="tag-icon" />
          <span>Google Maps Active</span>
        </div>
      </div>
    </header>
  );
}
