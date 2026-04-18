const API_URL = 'http://localhost:3000/api/water';
const REFRESH_RATE = 3000;

// DOM Elements
const tdsEl = document.getElementById('tds');
const turbidityEl = document.getElementById('turbidity');
const statusIndicator = document.getElementById('status-indicator');
const statusText = document.getElementById('status-text');

// Hero Result Elements (Feature 1)
const heroCard = document.getElementById('hero-card');
const heroIcon = document.getElementById('hero-icon');
const heroStatusLabel = document.getElementById('hero-status-label');
const heroMainMessage = document.getElementById('hero-main-message');
const heroTdsPill = document.getElementById('hero-tds-pill');
const heroTurbPill = document.getElementById('hero-turb-pill');
const heroPhPill = document.getElementById('hero-ph-pill');

// Alert Elements (Feature 3)
const floatingAlert = document.getElementById('floating-alert');
const alertReason = document.getElementById('alert-reason');

// Guideline Elements (Feature 2)
const guideGarden = document.getElementById('guide-garden');
const guideFloor = document.getElementById('guide-floor');
const guideWash = document.getElementById('guide-wash');
const guideToilet = document.getElementById('guide-toilet');
const guideNone = document.getElementById('guide-none');

// Chart Setup (Feature 6)
const ctx = document.getElementById('qualityChart').getContext('2d');
let gradientTDS = ctx.createLinearGradient(0, 0, 0, 400);
gradientTDS.addColorStop(0, 'rgba(56, 189, 248, 0.4)');
gradientTDS.addColorStop(1, 'rgba(56, 189, 248, 0.0)');

let gradientTurbidity = ctx.createLinearGradient(0, 0, 0, 400);
gradientTurbidity.addColorStop(0, 'rgba(192, 132, 252, 0.4)');
gradientTurbidity.addColorStop(1, 'rgba(192, 132, 252, 0.0)');

const qualityChart = new Chart(ctx, {
    type: 'line',
    data: {
        labels: [],
        datasets: [
            {
                label: 'TDS (ppm)',
                data: [],
                borderColor: '#38bdf8',
                backgroundColor: gradientTDS,
                borderWidth: 3,
                tension: 0.4,
                fill: true,
                yAxisID: 'y',
                pointRadius: 3
            },
            {
                label: 'Turbidity (NTU)',
                data: [],
                borderColor: '#c084fc',
                backgroundColor: gradientTurbidity,
                borderWidth: 3,
                tension: 0.4,
                fill: true,
                yAxisID: 'y1',
                pointRadius: 3
            }
        ]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { labels: { color: '#f8fafc', font: { family: 'Outfit', size: 12 } } },
            annotation: {
                annotations: {
                    boxSafe: {
                        type: 'box', yMin: 0, yMax: 300,
                        backgroundColor: 'rgba(52, 211, 153, 0.05)', borderWidth: 0,
                        label: { display: true, content: 'Safe Zone', position: 'end', color: 'rgba(52, 211, 153, 0.5)' }
                    },
                    boxMod: {
                        type: 'box', yMin: 300, yMax: 900,
                        backgroundColor: 'rgba(251, 191, 36, 0.05)', borderWidth: 0,
                        label: { display: true, content: 'Moderate Zone', position: 'end', color: 'rgba(251, 191, 36, 0.5)' }
                    },
                    lineDanger: {
                        type: 'line', yMin: 1000, yMax: 1000,
                        borderColor: 'rgba(239, 68, 68, 0.6)', borderWidth: 2, borderDash: [5, 5],
                        label: { display: true, content: 'Danger Limit', position: 'end', backgroundColor: 'rgba(239, 68, 68, 0.8)', color: 'white' }
                    }
                }
            }
        },
        scales: {
            x: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#94a3b8' } },
            y: { display: true, position: 'left', grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#94a3b8' } },
            y1: { display: true, position: 'right', grid: { drawOnChartArea: false }, ticks: { color: '#94a3b8' } }
        },
        animation: { duration: 400 }
    }
});

const MAX_DATA_POINTS = 15;
let currentDataSnapshot = null;

// Format timestamp
const formatTime = (isoString) => isoString ? new Date(isoString).toLocaleTimeString() : new Date().toLocaleTimeString();

// Smart Logic UI State Mapper
const getDecisionState = (tds, turbidity) => {
    if (tds > 2000 || turbidity > 20) {
        return { class: 'state-red', icon: 'fa-ban', status: 'CRITICAL', text: 'NOT SUITABLE FOR ANY REUSE', severity: 'HIGH' };
    }
    if (tds > 900) {
        return { class: 'state-orange', icon: 'fa-toilet', status: 'RESTRICTED', text: 'ONLY SUITABLE FOR TOILET', severity: 'MODERATE' };
    }
    if (tds > 600) {
        return { class: 'state-yellow', icon: 'fa-shirt', status: 'ACCEPTABLE', text: 'SECONDARY WASHING OK', severity: 'LOW' };
    }
    if (tds >= 300) {
        return { class: 'state-green', icon: 'fa-broom', status: 'GOOD', text: 'FLOOR CLEANING OK', severity: 'NONE' };
    }
    return { class: 'state-green', icon: 'fa-seedling', status: 'OPTIMAL', text: 'SAFE FOR GARDENING', severity: 'NONE' };
};

// Feature 2: Dynamic Guideline Filter
const updateGuidelineFilter = (tds, turbidity) => {
    // Reset all to visible first
    const allCards = [guideGarden, guideFloor, guideWash, guideToilet, guideNone];
    allCards.forEach(card => card.classList.remove('hidden-card'));

    if (tds > 2000 || turbidity > 20) {
        [guideGarden, guideFloor, guideWash, guideToilet].forEach(c => c.classList.add('hidden-card'));
        return;
    }
    
    // Hide Not Suitable since it IS suitable for something
    guideNone.classList.add('hidden-card');

    if (tds >= 300) guideGarden.classList.add('hidden-card');
    if (tds >= 600) guideFloor.classList.add('hidden-card');
    if (tds >= 900) guideWash.classList.add('hidden-card');
};

// Feature 3: Intelligent Alert System
const handleAlerts = (tds, turbidity) => {
    if (tds > 1000 || turbidity > 20) {
        let reasons = [];
        if (tds > 1000) reasons.push(`TDS: ${tds} ppm`);
        if (turbidity > 20) reasons.push(`Turbidity: ${turbidity} NTU`);
        
        alertReason.textContent = reasons.join('  |  ');
        floatingAlert.classList.remove('hidden');
    } else {
        floatingAlert.classList.add('hidden');
    }
};

// Core Dashboard Update
const updateDashboard = (data) => {
    if (!data || data.tds === undefined) return;
    currentDataSnapshot = data;

    tdsEl.textContent = data.tds;
    turbidityEl.textContent = data.turbidity;

    // Trigger sliding animation on text change
    heroMainMessage.classList.remove('animate-slide');
    void heroMainMessage.offsetWidth; // trigger reflow
    heroMainMessage.classList.add('animate-slide');

    // Update Hero UI (Feature 1)
    const state = getDecisionState(data.tds, data.turbidity);
    heroCard.className = `hero-card glass-panel ${state.class}`;
    heroIcon.className = `fa-solid ${state.icon} fa-4x`;
    heroStatusLabel.textContent = `STATUS: ${state.status}`;
    heroMainMessage.textContent = state.text;
    
    // Update Pills
    let tdsText = data.tds + ' ppm';
    if(data.tds > 1000) tdsText += ' (HIGH)';
    heroTdsPill.textContent = `TDS: ${tdsText}`;
    heroTurbPill.textContent = `Turbidity: ${data.turbidity} NTU`;
    heroPhPill.textContent = `pH: ${data.ph !== undefined ? data.ph : 'N/A'}`;

    // Apply Smart Filters (Feature 2)
    updateGuidelineFilter(data.tds, data.turbidity);

    // Apply Alerts (Feature 3)
    handleAlerts(data.tds, data.turbidity);

    // Update Chart (Feature 6)
    const timeNow = formatTime(data.timestamp);
    document.getElementById('timestamp').textContent = `Last ping: ${timeNow}`;
    
    qualityChart.data.labels.push(timeNow);
    qualityChart.data.datasets[0].data.push(data.tds);
    qualityChart.data.datasets[1].data.push(data.turbidity);

    if (qualityChart.data.labels.length > MAX_DATA_POINTS) {
        qualityChart.data.labels.shift();
        qualityChart.data.datasets[0].data.shift();
        qualityChart.data.datasets[1].data.shift();
    }
    qualityChart.update();
};

// Polling Logic
const fetchData = async () => {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error('Network error');
        const data = await response.json();
        
        statusIndicator.classList.replace('disconnected', 'connected');
        statusText.textContent = 'Live';
        updateDashboard(data);
    } catch (error) {
        console.error('Fetch error:', error);
        statusIndicator.classList.replace('connected', 'disconnected');
        statusText.textContent = 'Offline';
    }
};

fetchData();
setInterval(fetchData, REFRESH_RATE);

// ==========================================
// Feature 4: PDF Report Generation
// ==========================================
document.getElementById('download-pdf-btn').addEventListener('click', () => {
    if (!currentDataSnapshot || !window.jspdf) {
        alert("Please wait for data to load before downloading the report.");
        return;
    }
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const state = getDecisionState(currentDataSnapshot.tds, currentDataSnapshot.turbidity);
    
    // Header
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("WOTA BOX AI PRO", 20, 25);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.text("Official Water Quality Assessment Report", 20, 32);
    
    // Body
    doc.setTextColor(30, 30, 30);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Current Analysis", 20, 60);
    
    // Data Table Simulation
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text(`Timestamp: ${new Date().toLocaleString()}`, 20, 75);
    doc.text(`TDS Level: ${currentDataSnapshot.tds} ppm`, 20, 85);
    doc.text(`Turbidity: ${currentDataSnapshot.turbidity} NTU`, 20, 95);
    doc.text(`pH Level: ${currentDataSnapshot.ph !== undefined ? currentDataSnapshot.ph : 'N/A'}`, 20, 105);
    
    // Decision Output
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("AI Decision & Recommendations", 20, 130);
    
    // Draw status box
    if(state.severity === 'HIGH') doc.setFillColor(239, 68, 68);
    else if(state.severity === 'MODERATE') doc.setFillColor(249, 115, 22);
    else if(state.severity === 'LOW') doc.setFillColor(234, 179, 8);
    else doc.setFillColor(34, 197, 94);
    
    doc.rect(20, 140, 170, 30, 'F');
    doc.setTextColor(255, 255, 255);
    doc.text(state.text, 30, 158);
    
    // Footer
    doc.setTextColor(150, 150, 150);
    doc.setFontSize(10);
    doc.text("Generated automatically by WOTA BOX Smart Decision System.", 20, 280);
    
    doc.save("WotaBox_Report.pdf");
});

// ==========================================
// Feature 5: pH Image Analysis UI Logic
// ==========================================
const uploadZone = document.getElementById('upload-zone');
const imageInput = document.getElementById('ph-image-input');
const imagePreview = document.getElementById('image-preview');
const uploadContent = document.getElementById('upload-content');
const analyzeBtn = document.getElementById('analyze-btn');
const analysisOutput = document.getElementById('analysis-output');
const extractedPhEl = document.getElementById('extracted-ph');
const phStatusEl = document.getElementById('ph-status');

uploadZone.addEventListener('click', () => imageInput.click());
uploadZone.addEventListener('dragover', (e) => { e.preventDefault(); uploadZone.style.borderColor = 'var(--neon-blue)'; });
uploadZone.addEventListener('dragleave', () => { uploadZone.style.borderColor = 'rgba(255, 255, 255, 0.2)'; });
uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.style.borderColor = 'rgba(255, 255, 255, 0.2)';
    if (e.dataTransfer.files.length) handleImageUpload(e.dataTransfer.files[0]);
});
imageInput.addEventListener('change', (e) => { if (e.target.files.length) handleImageUpload(e.target.files[0]); });

function handleImageUpload(file) {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        imagePreview.src = e.target.result;
        imagePreview.classList.remove('hidden');
        uploadContent.classList.add('hidden');
        analyzeBtn.disabled = false;
        analysisOutput.classList.add('hidden');
    };
    reader.readAsDataURL(file);
}

analyzeBtn.addEventListener('click', () => {
    analyzeBtn.textContent = 'Processing Vision...';
    analyzeBtn.disabled = true;
    
    setTimeout(() => {
        const mockPh = (Math.random() * (9.0 - 4.0) + 4.0).toFixed(1);
        extractedPhEl.textContent = mockPh;
        analysisOutput.classList.remove('hidden');
        
        phStatusEl.className = 'status-badge'; 
        if (mockPh < 6.5) {
            phStatusEl.innerHTML = '<i class="fa-solid fa-droplet"></i> Acidic Condition';
            phStatusEl.classList.add('status-acidic');
        } else if (mockPh > 8.5) {
            phStatusEl.innerHTML = '<i class="fa-solid fa-droplet"></i> Alkaline Condition';
            phStatusEl.classList.add('status-alkaline');
        } else {
            phStatusEl.innerHTML = '<i class="fa-solid fa-check"></i> Neutral (Safe Range)';
            phStatusEl.classList.add('status-neutral');
        }
        
        analyzeBtn.textContent = 'Analyze New Strip';
        analyzeBtn.disabled = false;
    }, 1500);
});
