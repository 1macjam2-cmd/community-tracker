// app.js – complete JavaScript with 24‑hour reset demo DB & review modal

(function() {
    "use strict";

    // ---------- DEMO DATABASE with 24‑hour reset ----------
    class DemoDatabase {
        constructor() {
            this.storageKey = 'communityTracker_reports';
            this.lastResetKey = 'communityTracker_lastReset';
            this.reports = [];
            this.listeners = [];
            this.initialize();
        }

        initialize() {
            const now = Date.now();
            const lastReset = localStorage.getItem(this.lastResetKey);
            const twentyFourHours = 24 * 60 * 60 * 1000;

            // If no reset timestamp or older than 24h → reset
            if (!lastReset || (now - parseInt(lastReset, 10)) > twentyFourHours) {
                localStorage.setItem(this.lastResetKey, String(now));
                this.seedFresh();
                this.saveToStorage();
            } else {
                // Load from storage
                const stored = localStorage.getItem(this.storageKey);
                if (stored) {
                    try {
                        this.reports = JSON.parse(stored);
                    } catch (e) {
                        this.seedFresh();
                        this.saveToStorage();
                    }
                } else {
                    this.seedFresh();
                    this.saveToStorage();
                }
            }
            this.notify();
        }

        seedFresh() {
            const now = Date.now();
            this.reports = [
                {
                    id: 'r1',
                    asset: 'Road / Bridge',
                    location: 'Lagos, Ajegunle',
                    description: 'The road don spoil well well. Potholes everywey.',
                    timestamp: now - 3600000,
                    resolved: false
                },
                {
                    id: 'r2',
                    asset: 'Electricity / Pole',
                    location: 'Ibadan, Oyo',
                    description: 'Light don cut for 3 days. Pole dey fall.',
                    timestamp: now - 7200000,
                    resolved: false
                },
                {
                    id: 'r3',
                    asset: 'Water / Pipe',
                    location: 'Port Harcourt, Rivers',
                    description: 'Pipe don burst, water dey flow for road.',
                    timestamp: now - 1800000,
                    resolved: false
                }
            ];
        }

        saveToStorage() {
            localStorage.setItem(this.storageKey, JSON.stringify(this.reports));
        }

        // CRUD
        addReport(asset, location, description) {
            const newReport = {
                id: 'r' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
                asset: asset,
                location: location.trim(),
                description: description.trim(),
                timestamp: Date.now(),
                resolved: false
            };
            this.reports.unshift(newReport);
            this.saveToStorage();
            this.notify();
            return newReport;
        }

        resolveReport(id) {
            const idx = this.reports.findIndex(r => r.id === id);
            if (idx !== -1) {
                this.reports.splice(idx, 1);
                this.saveToStorage();
                this.notify();
                return true;
            }
            return false;
        }

        deleteReport(id) {
            const idx = this.reports.findIndex(r => r.id === id);
            if (idx !== -1) {
                this.reports.splice(idx, 1);
                this.saveToStorage();
                this.notify();
                return true;
            }
            return false;
        }

        // Reactive subscription
        subscribe(callback) {
            this.listeners.push(callback);
            callback(this.reports);
        }

        notify() {
            this.listeners.forEach(cb => cb(this.reports));
        }

        // Force reset (for testing)
        forceReset() {
            localStorage.setItem(this.lastResetKey, String(Date.now()));
            this.seedFresh();
            this.saveToStorage();
            this.notify();
        }
    }

    // ---------- INIT DEMO DB ----------
    const db = new DemoDatabase();

    // ---------- DOM REFS ----------
    const form = document.getElementById('incidentForm');
    const assetSelect = document.getElementById('assetType');
    const locationInput = document.getElementById('location');
    const descInput = document.getElementById('issueDesc');
    const reportsContainer = document.getElementById('reportsContainer');
    const reportCount = document.getElementById('reportCount');
    const reviewBtn = document.getElementById('reviewBtn');
    const modal = document.getElementById('reviewModal');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const cancelReviewBtn = document.getElementById('cancelReviewBtn');
    const confirmSubmitBtn = document.getElementById('confirmSubmitBtn');
    const reviewAsset = document.getElementById('reviewAsset');
    const reviewLocation = document.getElementById('reviewLocation');
    const reviewDesc = document.getElementById('reviewDesc');

    // ---------- RENDER (realtime) ----------
    function renderReports(reports) {
        if (!reports || reports.length === 0) {
            reportsContainer.innerHTML = `<div class="empty-msg"><i class="fas fa-inbox"></i> No reports yet. Make you report something!</div>`;
            reportCount.textContent = '(0)';
            return;
        }

        reportCount.textContent = `(${reports.length})`;
        let html = '';
        reports.forEach((report) => {
            const date = new Date(report.timestamp).toLocaleString('en-NG', { hour12: true });
            let icon = 'fa-building';
            if (report.asset.toLowerCase().includes('road')) icon = 'fa-road';
            else if (report.asset.toLowerCase().includes('water')) icon = 'fa-water';
            else if (report.asset.toLowerCase().includes('electric')) icon = 'fa-bolt';
            else if (report.asset.toLowerCase().includes('security')) icon = 'fa-shield';
            else if (report.asset.toLowerCase().includes('waste')) icon = 'fa-trash';

            html += `
                <div class="report-item" data-id="${report.id}">
                    <div class="info">
                        <strong><i class="fas ${icon}" style="color:#2c7a7b; width:1.4rem;"></i> ${report.asset}</strong>
                        <span style="font-weight:500;"><i class="fas fa-location-dot" style="color:#5a6b7e;"></i> ${report.location}</span>
                        <span style="font-size:0.9rem;">${report.description}</span>
                        <span class="meta">
                            <span><i class="far fa-clock"></i> ${date}</span>
                            <span class="tag"><i class="fas fa-circle" style="color:#27ae60; font-size:0.5rem;"></i> active</span>
                        </span>
                    </div>
                    <div class="actions">
                        <button class="resolve-btn" data-id="${report.id}"><i class="fas fa-check"></i> Resolve</button>
                        <button class="delete-btn" data-id="${report.id}"><i class="fas fa-trash-can"></i></button>
                    </div>
                </div>
            `;
        });
        reportsContainer.innerHTML = html;

        // Attach events
        document.querySelectorAll('.resolve-btn').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                const id = this.dataset.id;
                if (db.resolveReport(id)) {
                    alert('✅ “Problem don resolve!” (Issue resolved)');
                }
            });
        });
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                const id = this.dataset.id;
                if (confirm('You sure? (Abeg confirm)')) {
                    db.deleteReport(id);
                }
            });
        });
    }

    db.subscribe(renderReports);

    // ---------- REVIEW MODAL (replay before sending) ----------
    let pendingReport = null;

    function openReview(asset, location, description) {
        reviewAsset.textContent = asset;
        reviewLocation.textContent = location;
        reviewDesc.textContent = description;
        modal.classList.add('active');
        pendingReport = { asset, location, description };
    }

    function closeReview() {
        modal.classList.remove('active');
        pendingReport = null;
    }

    // Review button click → show modal with current form data
    reviewBtn.addEventListener('click', function(e) {
        e.preventDefault();
        const asset = assetSelect.value;
        const location = locationInput.value.trim();
        const description = descInput.value.trim();

        if (!asset || !location || !description) {
            alert('Oya, fill all the fields o! (Please fill everything before review)');
            return;
        }
        openReview(asset, location, description);
    });

    // Close modal events
    closeModalBtn.addEventListener('click', closeReview);
    cancelReviewBtn.addEventListener('click', closeReview);
    modal.addEventListener('click', function(e) {
        if (e.target === modal) closeReview();
    });

    // Confirm submit from modal → actually submit
    confirmSubmitBtn.addEventListener('click', function() {
        if (!pendingReport) return;
        const { asset, location, description } = pendingReport;
        db.addReport(asset, location, description);
        form.reset();
        assetSelect.value = '';
        document.getElementById('micStatus').textContent = 'Tap to speak (Pidgin/English)';
        closeReview();
        alert('✅ Report don land! (Report submitted!) \n\n“We go take action. Na so we dey!”');
    });

    // ---------- FORM SUBMIT (now uses review flow) ----------
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        const asset = assetSelect.value;
        const location = locationInput.value.trim();
        const description = descInput.value.trim();

        if (!asset || !location || !description) {
            alert('Oya, fill all the fields o! (Please fill everything)');
            return;
        }
        // Open review modal instead of direct submit
        openReview(asset, location, description);
    });

    // ---------- VOICE / SPEECH ----------
    const micBtn = document.getElementById('micBtn');
    const micStatus = document.getElementById('micStatus');
    let recognition = null;
    let isListening = false;

    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = 'en-NG';

        recognition.onstart = function() {
            isListening = true;
            micBtn.classList.add('listening');
            micBtn.innerHTML = '<i class="fas fa-circle"></i> Listening...';
            micStatus.textContent = '🎤 dey hear you... speak Pidgin or English';
        };

        recognition.onerror = function() {
            isListening = false;
            micBtn.classList.remove('listening');
            micBtn.innerHTML = '<i class="fas fa-circle"></i> Speak';
            micStatus.textContent = '⚠️ No hear you. Tap again.';
        };

        recognition.onend = function() {
            isListening = false;
            micBtn.classList.remove('listening');
            micBtn.innerHTML = '<i class="fas fa-circle"></i> Speak';
            if (micStatus.textContent.includes('dey hear')) {
                micStatus.textContent = 'Tap to speak (Pidgin/English)';
            }
        };

        recognition.onresult = function(event) {
            let final = '';
            let interim = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    final += transcript;
                } else {
                    interim += transcript;
                }
            }
            if (final) {
                const current = descInput.value;
                descInput.value = current + (current ? ' ' : '') + final;
                micStatus.textContent = '✅ “We hear you!” — added to description';
                if (recognition) recognition.stop();
            } else if (interim) {
                micStatus.textContent = '🎤 hearing: "' + interim + '"';
            }
        };
    } else {
        micBtn.disabled = true;
        micBtn.style.opacity = '0.5';
        micStatus.textContent = '❌ Speech not supported.';
    }

    micBtn.addEventListener('click', function() {
        if (!recognition) return;
        if (isListening) {
            recognition.stop();
            return;
        }
        try {
            recognition.start();
        } catch (e) {}
    });

    // ---------- AUTO-RESET: 24-hour check is built into DB class ----------
    console.log('🔥 Community Tracker with 24h reset DB, review modal, Pidgin+English');
})();