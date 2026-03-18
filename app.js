// DOM Elements
const totalBedsVal = document.getElementById('totalBedsVal');
const availableBedsVal = document.getElementById('availableBedsVal');
const reservedBedsVal = document.getElementById('reservedBedsVal');
const occupiedBedsVal = document.getElementById('occupiedBedsVal');
const bedGrid = document.getElementById('bedGrid');
const allocationsList = document.getElementById('allocationsList');

// Modal Elements
const allocateBtn = document.getElementById('allocateBtn');
const allocationModal = document.getElementById('allocationModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelBtn = document.getElementById('cancelBtn');
const allocationForm = document.getElementById('allocationForm');

// Toast
const toast = document.getElementById('toast');
const toastMsg = document.getElementById('toastMsg');

// State: ML algorithms have predicted baseline configuration
let beds = [];
const TOTAL_BEDS = 24;
const WARDS = ['General', 'General', 'ICU', 'Emergency'];
let currentBedId = null;

// Auth check
const token = localStorage.getItem('healthAIToken');
if (!token) {
    window.location.href = 'login.html';
}

// Set user name
document.addEventListener('DOMContentLoaded', () => {
    const username = localStorage.getItem('healthAIUser');
    if(username) {
        document.querySelector('.user-profile .name').innerText = username;
    }
});

function logout() {
    localStorage.removeItem('healthAIToken');
    localStorage.removeItem('healthAIUser');
    window.location.href = 'login.html';
}

// Navigation UI
document.getElementById('logoutBtn').addEventListener('click', logout);

const navLinks = document.querySelectorAll('#navMenu a');
const spaViews = document.querySelectorAll('.spa-view');

navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        
        // Update active class on nav
        document.querySelectorAll('#navMenu li').forEach(li => li.classList.remove('active'));
        link.parentElement.classList.add('active');

        // Update active class on views
        const targetId = link.getAttribute('data-target');
        spaViews.forEach(view => {
            view.classList.remove('active');
            if(view.id === targetId) {
                view.classList.add('active');
            }
        });

        // Update header titles based on view
        const titleMap = {
            'view-dashboard': { title: 'Overview Dashboard', sub: 'Real-time tracking powered by Predictive ML' },
            'view-management': { title: 'Bed Management', sub: 'Complete facility directory and overrides' },
            'view-ml': { title: 'ML Predictions', sub: 'In-depth analytics and demand forecasting' },
            'view-patients': { title: 'Patient Log', sub: 'Currently admitted and allocated patients' },
            'view-settings': { title: 'System Settings', sub: 'Preferences and configurations' }
        };

        const headerInfo = titleMap[targetId];
        if(headerInfo) {
            document.getElementById('pageTitle').innerText = headerInfo.title;
            document.getElementById('pageSubtitle').innerText = headerInfo.sub;
        }
    });
});

// API Connection Functions
async function fetchBeds() {
    try {
        const response = await fetch('http://localhost:3000/api/beds', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.status === 401 || response.status === 403) {
            logout();
            return;
        }
        if (response.ok) {
            beds = await response.json();
            refreshUI();
        } else {
            console.error('Failed to fetch beds');
        }
    } catch (err) {
        console.error('Error fetching data API:', err);
    }
}

// Render Functions
function updateStats() {
    const total = beds.length;
    const available = beds.filter(b => b.status === 'Available').length;
    const reserved = beds.filter(b => b.status === 'Reserved').length;
    const occupied = beds.filter(b => b.status === 'Occupied').length;

    // Animate numbers
    animateValue(totalBedsVal, parseInt(totalBedsVal.innerText), total, 500);
    animateValue(availableBedsVal, parseInt(availableBedsVal.innerText), available, 500);
    animateValue(reservedBedsVal, parseInt(reservedBedsVal.innerText), reserved, 500);
    animateValue(occupiedBedsVal, parseInt(occupiedBedsVal.innerText), occupied, 500);
}

function renderBeds() {
    bedGrid.innerHTML = '';
    beds.forEach(bed => {
        const _div = document.createElement('div');
        _div.className = `bed-item status-${bed.status}`;
        
        let icon = 'fa-bed';
        if(bed.status === 'Occupied') icon = 'fa-bed-pulse';
        if(bed.status === 'Reserved') icon = 'fa-suitcase-medical';

        _div.innerHTML = `
            <i class="fa-solid ${icon} bed-icon"></i>
            <span class="bed-no">${bed.id}</span>
            <span class="bed-ward">${bed.ward}</span>
        `;
        
        // Allow clicking on beds for allocation or management
        _div.addEventListener('click', () => {
            if(bed.status === 'Available') {
                document.getElementById('wardSelect').value = bed.ward;
                openAllocateModal(bed.id);
            } else {
                openEditModal(bed.id);
            }
        });
        
        bedGrid.appendChild(_div);
    });
}

function updateInsights() {
    const bannerText = document.querySelector('.insight-text');
    const bannerIcon = document.querySelector('.insight-icon');
    const bannerPanel = document.querySelector('.ml-insight-banner');
    if(!bannerText) return;

    const icuTotal = beds.filter(b => b.ward === 'ICU').length;
    const icuOccupied = beds.filter(b => b.ward === 'ICU' && b.status !== 'Available').length;
    const icuUsage = icuTotal > 0 ? (icuOccupied / icuTotal) : 0;

    const genTotal = beds.filter(b => b.ward === 'General').length;
    const genOccupied = beds.filter(b => b.ward === 'General' && b.status !== 'Available').length;
    const genUsage = genTotal > 0 ? (genOccupied / genTotal) : 0;

    if (icuUsage >= 0.8) {
        bannerText.innerHTML = `<strong>CRITICAL AI Insight:</strong> ICU capacity is at or above 80%. High probability of shortage. Recommend step-down of stable patients.`;
        bannerPanel.style.borderLeftColor = 'var(--color-occupied)';
        bannerIcon.style.color = 'var(--color-occupied)';
    } else if (genUsage >= 0.8) {
        bannerText.innerHTML = `<strong>AI Insight:</strong> General ward is experiencing high volume. Anticipate bottleneck in Emergency Department admissions.`;
        bannerPanel.style.borderLeftColor = 'var(--color-reserved)';
        bannerIcon.style.color = 'var(--color-reserved)';
    } else {
        bannerText.innerHTML = `<strong>AI Insight:</strong> Capacity is stable. Predictive models show no abnormal admission spikes for the next 12 hours.`;
        bannerPanel.style.borderLeftColor = 'var(--primary-color)';
        bannerIcon.style.color = 'var(--primary-color)';
    }
}

function renderTable() {
    allocationsList.innerHTML = '';
    
    // Get recent 5 allocations
    const active = beds.filter(b => b.status !== 'Available').slice(0, 5);
    
    if(active.length === 0) {
        allocationsList.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-secondary)">No active allocations</td></tr>';
        return;
    }

    active.forEach(bed => {
        const _tr = document.createElement('tr');
        const timeStr = bed.patient && bed.patient.time ? bed.patient.time : new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        const nameStr = bed.patient ? bed.patient.name : 'Unknown';
        
        _tr.innerHTML = `
            <td><strong>${nameStr}</strong></td>
            <td>${bed.id}</td>
            <td>${bed.ward}</td>
            <td><span class="status-badge ${bed.status}">${bed.status}</span></td>
            <td>${timeStr}</td>
            <td><button class="action-btn" onclick="openEditModal('${bed.id}')">Manage</button></td>
        `;
        allocationsList.appendChild(_tr);
    });
}

function renderBedManagement() {
    const fullBedsList = document.getElementById('fullBedsList');
    if(!fullBedsList) return;
    fullBedsList.innerHTML = '';

    beds.forEach(bed => {
        const _tr = document.createElement('tr');
        const nameStr = bed.patient ? bed.patient.name : '-';
        
        _tr.innerHTML = `
            <td><strong>${bed.id}</strong></td>
            <td>${bed.ward}</td>
            <td><span class="status-badge ${bed.status}">${bed.status}</span></td>
            <td>${nameStr}</td>
            <td><button class="action-btn" onclick="openEditModal('${bed.id}')">Edit</button></td>
        `;
        fullBedsList.appendChild(_tr);
    });
}

function renderPatientsView() {
    const patientsList = document.getElementById('patientsDirectoryList');
    if(!patientsList) return;
    patientsList.innerHTML = '';

    const admittedPatients = beds.filter(b => b.status !== 'Available');
    
    if(admittedPatients.length === 0) {
        patientsList.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-secondary)">No patients admitted currently.</td></tr>';
        return;
    }

    admittedPatients.forEach(bed => {
        const _tr = document.createElement('tr');
        const timeStr = bed.patient && bed.patient.time ? bed.patient.time : '-';
        const nameStr = bed.patient ? bed.patient.name : 'Unknown';
        
        _tr.innerHTML = `
            <td><strong>${nameStr}</strong></td>
            <td>${bed.id}</td>
            <td>${bed.ward}</td>
            <td>${timeStr}</td>
        `;
        patientsList.appendChild(_tr);
    });
}

function refreshUI() {
    updateStats();
    renderBeds();
    renderTable();
    renderBedManagement();
    renderPatientsView();
    updateInsights();
}

// Helpers
function animateValue(obj, start, end, duration) {
    start = isNaN(start) ? 0 : start;
    if (start === end) return;
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        obj.innerHTML = Math.floor(progress * (end - start) + start);
        if (progress < 1) {
            window.requestAnimationFrame(step);
        } else {
            obj.innerHTML = end;
        }
    };
    window.requestAnimationFrame(step);
}

function showToast(message) {
    toastMsg.innerText = message;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Modal Logic
window.openAllocateModal = function(bedId = null) {
    currentBedId = bedId;
    document.getElementById('modalTitle').innerText = 'Allocate New Bed';
    document.getElementById('dischargeBtn').style.display = 'none';
    document.getElementById('confirmBtn').innerText = 'Confirm Allocation';
    if(bedId) {
        const b = beds.find(x => x.id === bedId);
        if(b) document.getElementById('wardSelect').value = b.ward;
    }
    allocationModal.classList.add('active');
}

window.openEditModal = function(bedId) {
    currentBedId = bedId;
    const bed = beds.find(b => b.id === bedId);
    if(!bed) return;
    
    document.getElementById('modalTitle').innerText = `Manage Bed ${bed.id}`;
    document.getElementById('patientName').value = bed.patient ? bed.patient.name : '';
    document.getElementById('wardSelect').value = bed.ward;
    document.getElementById('statusSelect').value = bed.status;
    
    document.getElementById('dischargeBtn').style.display = 'inline-block';
    document.getElementById('confirmBtn').innerText = 'Update Status';
    allocationModal.classList.add('active');
}

function closeModal() {
    allocationModal.classList.remove('active');
    allocationForm.reset();
    currentBedId = null;
}

allocateBtn.addEventListener('click', () => openAllocateModal(null));
closeModalBtn.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);

document.getElementById('dischargeBtn').addEventListener('click', async () => {
    if(currentBedId) {
        try {
            const res = await fetch('http://localhost:3000/api/beds/discharge', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` 
                },
                body: JSON.stringify({ bedId: currentBedId })
            });
            
            if (res.status === 401 || res.status === 403) return logout();

            if (res.ok) {
                showToast(`Patient discharged. Bed ${currentBedId} is now available.`);
                closeModal();
                await fetchBeds(); // Reload fresh data
            } else {
                alert("Failed to discharge patient.");
            }
        } catch (err) {
            console.error(err);
        }
    }
});

// Handle new registration or update
allocationForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('patientName').value;
    const ward = document.getElementById('wardSelect').value;
    const status = document.getElementById('statusSelect').value;

    let targetBedId = null;

    if(currentBedId) {
        targetBedId = currentBedId;
    } else {
        // Find first available bed in that ward
        let targetBed = beds.find(b => b.status === 'Available' && b.ward === (ward === 'General' ? 'General' : ward)); 
        // If no exact ward match, find any available
        if(!targetBed) {
            targetBed = beds.find(b => b.status === 'Available');
        }
        if (targetBed) {
            targetBedId = targetBed.id;
        }
    }

    if(targetBedId) {
        const time = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        
        try {
            const res = await fetch('http://localhost:3000/api/beds/allocate', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    bedId: targetBedId,
                    status: status,
                    patientName: name,
                    time: time
                })
            });

            if (res.status === 401 || res.status === 403) return logout();

            if (res.ok) {
                showToast(currentBedId ? `Bed ${targetBedId} updated!` : `Bed ${targetBedId} successfully allocated!`);
                closeModal();
                await fetchBeds();
            } else {
                alert("Failed to update bed allocation.");
            }
        } catch (err) {
            console.error(err);
        }
    } else {
        alert("CRITICAL WARNING: No beds available! System recommends transferring patients.");
    }
});

// App Start
document.addEventListener('DOMContentLoaded', () => {
    fetchBeds();
});
