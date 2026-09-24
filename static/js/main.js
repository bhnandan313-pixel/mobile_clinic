/**
 * Master coordinator binding UI state, network requests, and visual updates.
 */
document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Map
    MapManager.init();

    // 2. Cache DOM Elements
    const vanCountInput = document.getElementById('vanCount');
    const vanCountVal = document.getElementById('vanCountVal');
    const stopsPerVanInput = document.getElementById('stopsPerVan');
    const stopsPerVanVal = document.getElementById('stopsPerVanVal');
    const deployBtn = document.getElementById('deployBtn');
    const savePlanBtn = document.getElementById('savePlanBtn');
    const statusLog = document.getElementById('statusLog');
    const kpiCoverage = document.getElementById('kpiCoverage');
    const kpiPopulation = document.getElementById('kpiPopulation');
    const scheduleTableBody = document.querySelector('#scheduleTable tbody');

    let currentSimulation = null;

    // 3. Slider Binding
    vanCountInput.addEventListener('input', (e) => {
        vanCountVal.innerText = e.target.value;
    });

    stopsPerVanInput.addEventListener('input', (e) => {
        stopsPerVanVal.innerText = e.target.value;
    });

    // 4. Tab Navigation
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

            e.target.classList.add('active');
            document.getElementById(e.target.dataset.target).classList.add('active');
        });
    });

    // 5. Execution Pipeline
    deployBtn.addEventListener('click', async () => {
        const timeLimit = parseInt(document.querySelector('input[name="timeLimit"]:checked').value);
        const vanCount = parseInt(vanCountInput.value);
        const stopsPerVan = parseInt(stopsPerVanInput.value);

        const params = {
            time_limit: timeLimit,
            van_count: vanCount,
            stops_per_van: stopsPerVan
        };

        deployBtn.disabled = true;
        statusLog.innerText = `> Running K-Means partitioning & Greedy VRP on RAM...`;

        try {
            const data = await API.optimize(params);
            currentSimulation = { ...data, ...params };

            // Update KPIs
            kpiCoverage.innerText = `${data.impact.coverage_percentage}%`;
            kpiPopulation.innerText = data.impact.newly_covered_population.toLocaleString();

            // Calculate reach in km using 25km/h speed and 1.4 terrain penalty
            const reachRadiusKm = (timeLimit / 60) * 25 / 1.4;

            // Render Map & Charts
            MapManager.renderSimulation(data.routes, reachRadiusKm);
            ChartManager.renderCurve(vanCount, data.impact.coverage_percentage);

            // Populate Weekly Schedule Table
            renderScheduleTable(data.routes);

            statusLog.innerText = `> Optimization complete. Coverage: ${data.impact.coverage_percentage}%.`;
            savePlanBtn.disabled = false;

        } catch (err) {
            statusLog.innerText = `> Execution failed: ${err.message}`;
        } finally {
            deployBtn.disabled = false;
        }
    });

    // 6. Persistence Action
    savePlanBtn.addEventListener('click', async () => {
        if (!currentSimulation) return;

        savePlanBtn.disabled = true;
        statusLog.innerText = `> Persisting configuration to SQL...`;

        try {
            const res = await API.savePlan({
                van_count: currentSimulation.van_count,
                time_limit_min: currentSimulation.time_limit,
                impact: currentSimulation.impact,
                routes: currentSimulation.routes.map(r => ({
                    van_id: r.van_id,
                    stops: r.stops.map(s => (typeof s === 'object' ? s.id : s))
                }))
            });

            statusLog.innerText = `> Plan successfully saved. Record ID: #${res.plan_id}.`;
        } catch (err) {
            statusLog.innerText = `> Persistence failed: ${err.message}`;
            savePlanBtn.disabled = false;
        }
    });

    function renderScheduleTable(routes) {
        scheduleTableBody.innerHTML = '';
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        routes.forEach(van => {
            const row = document.createElement('tr');
            let cols = `<td><strong>Van ${van.van_id}</strong></td>`;

            for (let i = 0; i < 6; i++) {
                if (i < van.stops.length) {
                    const stop = van.stops[i];
                    const label = typeof stop === 'object' ? (stop.name || `ID: ${stop.id}`) : `Village ${stop}`;
                    cols += `<td>${label}</td>`;
                } else {
                    cols += `<td style="color: rgba(255,255,255,0.15);">--</td>`;
                }
            }

            row.innerHTML = cols;
            scheduleTableBody.appendChild(row);
        });
    }
});