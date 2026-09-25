import React, { useState } from 'react';
import { Calendar, Search, Copy, Check, FileDown, Route, AlertCircle } from 'lucide-react';

const VAN_PALETTE = ['#0284c7', '#0d9488', '#d97706', '#7c3aed', '#e11d48'];

export default function WeeklySchedulePanel({ routes }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [copied, setCopied] = useState(false);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  if (!routes || routes.length === 0) {
    return (
      <div className="schedule-empty-state">
        <Route size={42} className="empty-icon" />
        <h3>No Routing Simulation Generated</h3>
        <p>Switch to the <strong>Fleet Dispatcher</strong> tab and click <strong>Deploy Clinic Fleet</strong> to calculate the optimal multi-van village schedule.</p>
      </div>
    );
  }

  const filteredRoutes = routes.filter((van) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const vanMatch = `van ${van.van_id}`.includes(term);
    const stopMatch = van.stops.some((s) => {
      const name = typeof s === 'object' ? (s.name || `village ${s.id}`) : `village ${s}`;
      return name.toLowerCase().includes(term);
    });
    return vanMatch || stopMatch;
  });

  const exportCSV = () => {
    let csv = 'Van ID,Day,Stop Order,Village Name,Latitude,Longitude\n';
    routes.forEach((van) => {
      van.stops.forEach((stop, i) => {
        const day = days[i] || `Day ${i + 1}`;
        const name = typeof stop === 'object' ? (stop.name || `Village #${stop.id}`) : `Village #${stop}`;
        const lat = typeof stop === 'object' ? stop.lat : '';
        const lon = typeof stop === 'object' ? stop.lon : '';
        csv += `Van ${van.van_id},${day},${i + 1},"${name}",${lat},${lon}\n`;
      });
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mobile_clinic_dispatch_schedule_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const copySchedule = () => {
    let summary = 'PULSE_ROUTE WEEKLY DISPATCH MATRIX:\n\n';
    routes.forEach((van) => {
      summary += `VAN ${van.van_id}:\n`;
      van.stops.forEach((s, idx) => {
        const day = days[idx] || `Day ${idx + 1}`;
        const name = typeof s === 'object' ? (s.name || `Village #${s.id}`) : `Village #${s}`;
        summary += `  ${day}: ${name}\n`;
      });
      summary += '\n';
    });

    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="schedule-container glass-panel">
      <div className="schedule-header">
        <div>
          <h2 className="section-heading">Weekly Fleet Routing Matrix</h2>
          <p className="section-subheading">Greedy Manhattan VRP sequence balanced across clustered regions.</p>
        </div>

        <div className="schedule-actions">
          <div className="search-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder="Filter by van or village..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>

          <button className="btn btn-secondary action-btn" onClick={copySchedule}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button className="btn btn-secondary action-btn" onClick={exportCSV}>
            <FileDown size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="table-responsive">
        <table className="modern-table">
          <thead>
            <tr>
              <th style={{ width: '130px' }}>Van Unit</th>
              {days.map((d) => (
                <th key={d}>{d.slice(0, 3)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredRoutes.map((van) => {
              const color = VAN_PALETTE[(van.van_id - 1) % VAN_PALETTE.length];
              return (
                <tr key={van.van_id}>
                  <td>
                    <div className="van-badge-cell" style={{ borderColor: color, color }}>
                      <span className="dot" style={{ backgroundColor: color }}></span>
                      <span>VAN {van.van_id}</span>
                    </div>
                  </td>
                  {days.map((day, i) => {
                    const stop = van.stops[i];
                    if (!stop) {
                      return (
                        <td key={day} className="cell-empty">
                          <span>&mdash;</span>
                        </td>
                      );
                    }
                    const name = typeof stop === 'object' ? (stop.name || `Village #${stop.id}`) : `Village #${stop}`;
                    return (
                      <td key={day}>
                        <div className="stop-pill" title={name}>
                          <span className="stop-order">{i + 1}</span>
                          <span className="stop-text">{name}</span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
