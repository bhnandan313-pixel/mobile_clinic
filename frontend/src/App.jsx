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
  const [targetPopulation, setTargetPopulation] = useState('');

  // Simulation output state
  const [simulationData, setSimulationData] = useState(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusLog, setStatusLog] = useState('> System idle. Ready for dispatch parameters.');
  const [activeVanFilter, setActiveVanFilter] = useState(null);
  const [savedPlanId, setSavedPlanId] = useState(null);

  const triggerConfetti = () => {
    // Subtle, elegant executive pulse (professional slate & muted medical cyan)
    confetti({
      particleCount: 25,
      spread: 45,
      origin: { y: 0.85 },
      colors: ['#0284c7', '#0d9488', '#38bdf8', '#e2e8f0'],
      ticks: 120,
      gravity: 1.2,
      scalar: 0.7
    });
  };

  const handleDeploy = async () => {
    setIsOptimizing(true);
    const popGoalMsg = targetPopulation ? ` with quota goal of ${Number(targetPopulation).toLocaleString()} people` : '';
    setStatusLog(`> Initializing K-Means clustering and Manhattan VRP over 12,000 villages on RAM${popGoalMsg}...`);

    try {
      const data = await optimizeClinics({
        time_limit: timeLimit,
        van_count: vanCount,
        stops_per_van: stopsPerVan,
        target_population: targetPopulation || null,
      });

      setSimulationData(data);
      const quotaMsg = data.impact.target_population 
        ? ` (Target: ${data.impact.target_population.toLocaleString()} | Met: ${data.impact.target_met ? 'YES' : 'MAX FLEET CAPACITY'})`
        : '';
      setStatusLog(
        `> Optimization complete. Episodic Coverage: ${data.impact.coverage_percentage}%. Population: ${data.impact.newly_covered_population.toLocaleString()} individuals.${quotaMsg}`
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
              targetPopulation={targetPopulation}
              setTargetPopulation={setTargetPopulation}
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
                vanCount={simulationData?.routes?.length || vanCount}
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
