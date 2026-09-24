import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import Navbar from './components/Navbar';
import ImpactHUD from './components/ImpactHUD';
import MapComponent from './components/MapComponent';
import DispatchSidebar from './components/DispatchSidebar';
import AccessibilityPredictor from './components/AccessibilityPredictor';
import WeeklySchedulePanel from './components/WeeklySchedulePanel';
import { optimizeClinics, saveSimulationPlan } from './services/api';
import './App.css';

export default function App() {
  const [activeTab, setActiveTab] = useState('dispatcher');

  // Dispatch parameters
  const [timeLimit, setTimeLimit] = useState(60);
  const [vanCount, setVanCount] = useState(3);
  const [stopsPerVan, setStopsPerVan] = useState(5);

  // Simulation output state
  const [simulationData, setSimulationData] = useState(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusLog, setStatusLog] = useState('> System idle. Ready for dispatch parameters.');
  const [activeVanFilter, setActiveVanFilter] = useState(null);
  const [savedPlanId, setSavedPlanId] = useState(null);

  const triggerConfetti = () => {
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.8 },
      colors: ['#00f2fe', '#10b981', '#f59e0b', '#f43f5e']
    });
  };

  const handleDeploy = async () => {
    setIsOptimizing(true);
    setStatusLog('> Initializing K-Means clustering and Manhattan VRP over 12,000 villages on RAM...');

    try {
      const data = await optimizeClinics({
        time_limit: timeLimit,
        van_count: vanCount,
        stops_per_van: stopsPerVan,
      });

      setSimulationData(data);
      setStatusLog(
        `> Optimization complete. Episodic Coverage: ${data.impact.coverage_percentage}%. Population: ${data.impact.newly_covered_population.toLocaleString()} individuals.`
      );
      triggerConfetti();
    } catch (err) {
      setStatusLog(`> Execution failed: ${err.message}`);
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleSavePlan = async () => {
    if (!simulationData) return;
    setIsSaving(true);
    setStatusLog('> Persisting fleet deployment configuration to SQLite database...');

    try {
      const res = await saveSimulationPlan({
        van_count: vanCount,
        time_limit_min: timeLimit,
        impact: simulationData.impact,
        routes: simulationData.routes.map((r) => ({
          van_id: r.van_id,
          stops: r.stops.map((s) => (typeof s === 'object' ? s.id : s)),
        })),
      });

      setSavedPlanId(res.plan_id);
      setStatusLog(`> Deployment plan #${res.plan_id} successfully saved to SQL archive.`);
    } catch (err) {
      setStatusLog(`> Persistence failed: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const reachKm = (timeLimit / 60) * 25 / 1.4;

  return (
    <div className="app-layout">
      {/* Top Header */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        simulationCount={simulationData ? simulationData.routes.length : 0}
      />

      {/* Main Content Area */}
      <main className="app-main">
        {activeTab === 'dispatcher' && (
          <div className="dispatcher-view">
            {/* Sidebar Controls */}
            <DispatchSidebar
              timeLimit={timeLimit}
              setTimeLimit={setTimeLimit}
              vanCount={vanCount}
              setVanCount={setVanCount}
              stopsPerVan={stopsPerVan}
              setStopsPerVan={setStopsPerVan}
              onDeploy={handleDeploy}
              onSavePlan={handleSavePlan}
              isOptimizing={isOptimizing}
              isSaving={isSaving}
              statusLog={statusLog}
              hasSimulation={Boolean(simulationData)}
            />

            {/* Map Canvas with Floating HUD */}
            <div className="map-section">
              <ImpactHUD
                impact={simulationData?.impact}
                vanCount={vanCount}
                stopsPerVan={stopsPerVan}
              />
              <MapComponent
                routes={simulationData?.routes}
                reachRadiusKm={reachKm}
                activeVanFilter={activeVanFilter}
                setActiveVanFilter={setActiveVanFilter}
              />
            </div>
          </div>
        )}

        {activeTab === 'predictor' && (
          <div className="page-view">
            <AccessibilityPredictor />
          </div>
        )}

        {activeTab === 'schedule' && (
          <div className="page-view">
            <WeeklySchedulePanel routes={simulationData?.routes} />
          </div>
        )}
      </main>
    </div>
  );
}
