/**
 * Chart manager handling diminishing returns visualization.
 * Strictly enforces destroy-before-redraw to prevent canvas memory leaks.
 */
const ChartManager = {
    chartInstance: null,

    renderCurve(activeVans, achievedCoverage) {
        const ctx = document.getElementById('coverageChart').getContext('2d');

        if (this.chartInstance) {
            this.chartInstance.destroy();
        }

        // Model diminishing returns across 1 through 5 vans based on the current output
        const labels = ['1 Van', '2 Vans', '3 Vans', '4 Vans', '5 Vans'];
        const simulatedData = [1, 2, 3, 4, 5].map(v => {
            if (v === activeVans) return achievedCoverage;
            // Logarithmic approximation relative to user-specified run
            const scale = Math.log2(v + 1) / Math.log2(activeVans + 1);
            return Math.min(100, (achievedCoverage * scale)).toFixed(1);
        });

        this.chartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Coverage Reach %',
                    data: simulatedData,
                    borderColor: '#00f0ff',
                    backgroundColor: 'rgba(0, 240, 255, 0.08)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.3,
                    pointBackgroundColor: labels.map((_, i) => (i + 1 === activeVans ? '#ff007f' : '#00f0ff')),
                    pointRadius: labels.map((_, i) => (i + 1 === activeVans ? 6 : 3))
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: { color: '#8b949e', font: { family: 'JetBrains Mono', size: 10 } }
                    },
                    y: {
                        min: 0,
                        max: 100,
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: { color: '#8b949e', font: { family: 'JetBrains Mono', size: 10 } }
                    }
                }
            }
        });
    }
};