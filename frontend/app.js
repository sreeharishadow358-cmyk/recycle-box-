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
const guideCards = document.querySelectorAll('.g-card');
const guideGarden = document.getElementById('guide-garden');
const guideFloor = document.getElementById('guide-floor');
const guideWash = document.getElementById('guide-wash');
const guideToilet = document.getElementById('guide-toilet');
const guideNone = document.getElementById('guide-none');

// Modal Elements (Feature 1 & 4)
const decisionModal = document.getElementById('decision-modal');
const closeModalBtn = document.getElementById('close-modal');
const modalTitle = document.getElementById('modal-title');
const modalIcon = document.getElementById('modal-icon');
const modalWhy = document.getElementById('modal-why');
const modalBreakdown = document.getElementById('modal-breakdown');
const modalRestrictions = document.getElementById('modal-restrictions');
const modalRecommendations = document.getElementById('modal-recommendations');
const modalTdsVal = document.getElementById('modal-tds-val');
const tdsProgressIndicator = document.getElementById('tds-progress-indicator');

// Chatbot Elements (Feature 2)
const chatToggleBtn = document.getElementById('chat-toggle-btn');
const chatWindow = document.getElementById('chat-window');
const closeChatBtn = document.getElementById('close-chat');
const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const sendChatBtn = document.getElementById('send-chat');
const quickQs = document.querySelectorAll('.quick-q');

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

// Feature 3 & 5: Intelligent Contextual Alert System
const handleAlerts = (tds, turbidity) => {
    if (tds > 1000 || turbidity > 20) {
        let reasons = [];
        if (tds > 1000) reasons.push(`High TDS detected (${tds} ppm). Not suitable for plants due to salt accumulation.`);
        if (turbidity > 20) reasons.push(`High Turbidity (${turbidity} NTU) indicates suspended solids. Requires filtration.`);
        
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
    
    // Feature 6: Report Enhancement
    doc.setTextColor(30, 30, 30);
    doc.setFont("helvetica", "bold");
    doc.text("Detailed Breakdown", 20, 185);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.text(`Why: Classified as ${state.severity} risk based on TDS of ${currentDataSnapshot.tds} ppm and Turbidity of ${currentDataSnapshot.turbidity} NTU.`, 20, 195);
    doc.text(`Suggested Usage: ${state.text}.`, 20, 205);
    
    let riskFactor = "None detected.";
    if(state.severity === 'HIGH') riskFactor = "Severe scaling, plant salt damage, health risks if consumed.";
    else if(state.severity === 'MODERATE') riskFactor = "Minor scaling, unsafe for sensitive plants.";
    
    doc.text(`Risk Factors: ${riskFactor}`, 20, 215);
    doc.text(`Improvement Tips: Use RO filtration to lower TDS. Use sand filters for Turbidity.`, 20, 225);
    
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

// ==========================================
// Feature 1 & 4: Modal & Card Interaction Logic
// ==========================================

// Ripple effect function
function createRipple(event, element) {
    const circle = document.createElement('span');
    const diameter = Math.max(element.clientWidth, element.clientHeight);
    const radius = diameter / 2;
    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${event.clientX - element.getBoundingClientRect().left - radius}px`;
    circle.style.top = `${event.clientY - element.getBoundingClientRect().top - radius}px`;
    circle.classList.add('ripple');
    const ripple = element.querySelector('.ripple');
    if (ripple) { ripple.remove(); }
    element.appendChild(circle);
}

// Modal Content Data
const categoryData = {
    'guide-garden': { title: 'Gardening', icon: 'fa-seedling', maxTds: 300, 
        restrictions: ['Not suitable for drinking'], recs: ['Use for watering plants', 'Ensure soil drainage'] },
    'guide-floor': { title: 'Floor Cleaning', icon: 'fa-broom', maxTds: 600, 
        restrictions: ['Not suitable for drinking', 'Not for sensitive plants (salt buildup)'], recs: ['Use for hard floors', 'Safe for tiles'] },
    'guide-wash': { title: 'Secondary Wash', icon: 'fa-shirt', maxTds: 900, 
        restrictions: ['Not for drinking', 'Not for plants', 'May leave minor spots on glass'], recs: ['Use for vehicle wash', 'Use for outdoor equipment'] },
    'guide-toilet': { title: 'Toilet Use', icon: 'fa-toilet', maxTds: 2000, 
        restrictions: ['Strictly non-potable', 'Do not use for plants/washing'], recs: ['Flushing only', 'Use pipe anti-scaling agents if TDS > 1500'] },
    'guide-none': { title: 'Not Suitable', icon: 'fa-ban', maxTds: 9999, 
        restrictions: ['Severe health risk if consumed', 'Damages soil', 'Scales pipes severely'], recs: ['Use Heavy RO filtration', 'Discard safely'] }
};

guideCards.forEach(card => {
    card.addEventListener('click', function(e) {
        if(this.classList.contains('hidden-card')) return;
        createRipple(e, this);
        
        setTimeout(() => openModal(this.id), 300);
    });
});

function openModal(cardId) {
    if(!currentDataSnapshot) return;
    const data = categoryData[cardId];
    const currentTds = currentDataSnapshot.tds;
    const currentTurb = currentDataSnapshot.turbidity;
    
    modalTitle.textContent = data.title;
    modalIcon.className = `fa-solid ${data.icon} fa-2x`;
    
    // Progress Bar Indicator (Feature 4)
    modalTdsVal.textContent = `${currentTds} ppm`;
    let percent = (currentTds / 1200) * 100;
    if(percent > 100) percent = 100;
    tdsProgressIndicator.style.left = `${percent}%`;
    
    // Why text
    let whyText = `TDS is ${currentTds} ppm `;
    if(currentTds <= data.maxTds) {
        whyText += `which is within the safe limit (${data.maxTds} ppm) for ${data.title}. `;
    } else {
        whyText += `which exceeds the safe limit (${data.maxTds} ppm) for ${data.title}. `;
    }
    if(currentTurb > 20) {
        whyText += `However, high turbidity (${currentTurb} NTU) might cause issues.`;
    } else {
        whyText += `Turbidity is acceptable (${currentTurb} NTU).`;
    }
    modalWhy.textContent = whyText;
    
    // Breakdown
    modalBreakdown.innerHTML = `
        <li><strong>TDS:</strong> ${currentTds} ppm &rarr; ${currentTds < 300 ? 'Good' : (currentTds < 900 ? 'Moderate' : 'High')}</li>
        <li><strong>Turbidity:</strong> ${currentTurb} NTU &rarr; ${currentTurb < 5 ? 'Clear' : (currentTurb < 20 ? 'Acceptable' : 'Cloudy')}</li>
    `;
    
    // Restrictions & Recs
    modalRestrictions.innerHTML = data.restrictions.map(r => `<li>${r}</li>`).join('');
    modalRecommendations.innerHTML = data.recs.map(r => `<li>${r}</li>`).join('');
    
    decisionModal.classList.remove('hidden');
}

closeModalBtn.addEventListener('click', () => decisionModal.classList.add('hidden'));
decisionModal.addEventListener('click', (e) => {
    if(e.target === decisionModal) decisionModal.classList.add('hidden');
});

// ==========================================
// Feature 2: AI Mini Chatbot Logic
// ==========================================

chatToggleBtn.addEventListener('click', () => {
    chatWindow.classList.toggle('hidden');
    chatToggleBtn.classList.remove('pulse-anim'); // Stop pulsating once opened
});
closeChatBtn.addEventListener('click', () => {
    chatWindow.classList.add('hidden');
});

function addMessage(text, isUser = false) {
    const msg = document.createElement('div');
    msg.className = `message ${isUser ? 'user-message' : 'ai-message'}`;
    msg.textContent = text;
    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function handleUserQuery(query) {
    if(!query.trim()) return;
    addMessage(query, true);
    chatInput.value = '';
    
    setTimeout(() => {
        const lowerQ = query.toLowerCase();
        let response = "I'm not sure about that. Try asking about plants, quality improvement, or restrictions.";
        
        if(!currentDataSnapshot) {
            response = "I am currently waiting for live data. Please try again in a moment.";
        } else {
            const tds = currentDataSnapshot.tds;
            const turb = currentDataSnapshot.turbidity;
            
            if(lowerQ.includes('plant') || lowerQ.includes('garden')) {
                if(tds > 300) {
                    response = `Your current TDS is ${tds} ppm, which is too high for plants. High salts will accumulate in the soil, causing osmotic stress and leaf burn. I recommend using it for floor cleaning instead.`;
                } else {
                    response = `Yes! With a TDS of ${tds} ppm, the water is perfectly safe for watering plants without causing salt buildup.`;
                }
            } else if(lowerQ.includes('improve') || lowerQ.includes('filter') || lowerQ.includes('quality')) {
                response = `To improve water quality: ` + 
                           (tds > 300 ? `Use Reverse Osmosis (RO) to reduce TDS from ${tds} ppm. ` : `TDS (${tds} ppm) is already good. `) +
                           (turb > 5 ? `Use a sediment/sand filter to clear the ${turb} NTU turbidity.` : `Turbidity is fine.`);
            } else if(lowerQ.includes('drink')) {
                response = `Never use this water for drinking unless properly treated with RO and UV. Current TDS is ${tds} ppm.`;
            } else if(lowerQ.includes('why') || lowerQ.includes('suitable') || lowerQ.includes('use')) {
                 response = `Based on a TDS of ${tds} ppm and Turbidity of ${turb} NTU, this water is best suited for ${getDecisionState(tds, turb).text}. High dissolved solids restrict finer uses.`;
            }
        }
        
        addMessage(response, false);
    }, 600);
}

sendChatBtn.addEventListener('click', () => handleUserQuery(chatInput.value));
chatInput.addEventListener('keypress', (e) => { if(e.key === 'Enter') handleUserQuery(chatInput.value); });
quickQs.forEach(btn => {
    btn.addEventListener('click', () => {
        handleUserQuery(btn.textContent);
    });
});
