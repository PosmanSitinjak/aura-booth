/**
 * AURA Booth - Core Application Logic
 * Premium, client-side web photobooth.
 */

// Global Error Logger (console only for production safety)
window.addEventListener('error', (e) => {
    console.error('Unhandled JS Error:', e.message, 'at', e.filename || 'unknown', e.lineno);
});

document.addEventListener('DOMContentLoaded', () => {
    // --- Elements Query ---
    
    // Steps
    const step1 = document.getElementById('step-1');
    const step2 = document.getElementById('step-2');
    const step3 = document.getElementById('step-3');
    
    // Step 1 Elements
    const categoryTabs = document.querySelectorAll('.category-tab');
    const layoutCards = document.querySelectorAll('.layout-card');
    const stepperItems = document.querySelectorAll('.stepper-item');
    const stepperStep3 = document.getElementById('stepper-step-3');
    
    // Step 2 Elements
    const backToLayoutBtn = document.getElementById('back-to-layout-btn');
    const activeLayoutDisplayText = document.getElementById('active-layout-display-text');
    const photoCountBadge = document.getElementById('photo-count-badge');
    const livePosesStrip = document.getElementById('live-poses-strip');
    const livePosesCounter = document.getElementById('live-poses-counter');
    const liveTemplateCanvas = document.getElementById('live-template-canvas');
    const liveTemplateSlotLabel = document.getElementById('live-template-slot-label');
    const countdownDurationSelect = document.getElementById('countdown-duration');
    const countdownSegBtns = document.querySelectorAll('.seg-btn[data-countdown]');
    const cameraSelect = document.getElementById('camera-select');
    const startCameraBtn = document.getElementById('start-camera-btn');
    const mirrorToggleBtn = document.getElementById('mirror-toggle-btn');
    const muteToggleBtn = document.getElementById('mute-toggle-btn');
    const cancelCaptureBtn = document.getElementById('cancel-capture-btn');
    const uploadPhotosBtn = document.getElementById('upload-photos-btn');
    const placeholderUploadBtn = document.getElementById('placeholder-upload-btn');
    const uploadPhotosInput = document.getElementById('upload-photos-input');
    
    const video = document.getElementById('webcam');
    const canvas = document.getElementById('filter-canvas');
    const ctx = canvas.getContext('2d');
    
    const gridHelper = document.getElementById('grid-helper');
    const flashOverlay = document.getElementById('flash-overlay');
    const countdownOverlay = document.getElementById('countdown-overlay');
    const countdownNumber = document.getElementById('countdown-number');
    const captureIndicator = document.getElementById('capture-indicator');
    const indicatorText = document.getElementById('indicator-text');
    const captureBtn = document.getElementById('capture-btn');
    
    // Step 3 Elements
    const previewContainer = document.getElementById('preview-container');
    const compiledPreviewImg = document.getElementById('compiled-preview-img');
    const borderThicknessInput = document.getElementById('border-thickness');
    const cornerRadiusInput = document.getElementById('corner-radius');
    const borderValLabel = document.getElementById('border-val');
    const radiusValLabel = document.getElementById('radius-val');
    const stampTextInput = document.getElementById('stamp-text');
    const showDateCheckbox = document.getElementById('show-date');
    const applyGrainCheckbox = document.getElementById('apply-grain');
    
    const framePresetBtns = document.querySelectorAll('.frame-preset-btn');
    const customColorInput = document.getElementById('custom-frame-color');
    const colorHexLabel = document.getElementById('color-hex-label');
    const frameColorGroup = document.getElementById('frame-color-group');
    const framePatternGroup = document.getElementById('frame-pattern-group');
    const stickerThemeGroup = document.getElementById('sticker-theme-group');
    const classicCustomizerSections = document.getElementById('classic-customizer-sections');
    const editorLayoutSwitcher = document.getElementById('editor-layout-switcher');
    const editorSwitcherGroup = document.getElementById('editor-switcher-group');
    const editorActiveTag = document.getElementById('editor-active-tag');
    const editorFilterPills = document.querySelectorAll('.editor-pill');
    const fixedBgNote = document.getElementById('fixed-bg-note');
    
    const uploadTriggerBtn = document.getElementById('upload-trigger-btn');
    const fileInput = document.getElementById('custom-frame-upload');
    const uploadStatus = document.getElementById('upload-status');
    const uploadFilename = document.getElementById('upload-filename');
    const clearUploadBtn = document.getElementById('clear-upload-btn');
    
    const stickerSelectBtns = document.querySelectorAll('.sticker-select-btn');
    
    const downloadBtn = document.getElementById('download-btn');
    const shareBtn = document.getElementById('share-btn');
    const downloadGifBtn = document.getElementById('download-gif-btn');
    const retakeBtn = document.getElementById('retake-btn');
    const retakeCameraBtn = document.getElementById('retake-camera-btn');
    
    // Modals
    const viewModal = document.getElementById('view-modal');
    const closeViewBtn = document.getElementById('close-view-btn');
    const viewModalImg = document.getElementById('view-modal-img');
    const viewDownloadBtn = document.getElementById('view-download-btn');
    
    // --- State Variables ---
    let activeStep = 1;
    let cameraStream = null;
    let streamActive = false;
    let activeFilter = 'normal';
    const initialActiveCard = document.querySelector('.layout-card.active');
    let activeLayout = initialActiveCard ? initialActiveCard.getAttribute('data-layout') : 'tpl_daily_times';
    let activeFramePreset = 'white';
    let activePattern = 'none';
    let isCapturing = false;
    let isCompilingGif = false;
    let captureSessionId = 0;
    let renderLoopId = null;
    let cameraRequestId = 0;
    let liveTemplateFrameTick = 0;
    let liveTargetSlotIndex = 0;
    
    let audioCtx = null;
    let soundEnabled = true;
    let mirrorEnabled = true;
    let capturedFrames = [];
    let currentSessionGalleryId = null;
    
    let customColor = null;
    let customFrameImage = null;
    let placedStickers = [];
    let selectedDeviceId = '';
    let activeStickerTheme = 'none';
    let themeImages = { doraemon: null, masha: null, arcade: null, cosmic: null, girlypop: null, sanrio: null };
    const themeLoadingPromises = {};
    const templateImages = {};
    const templateLoadingPromises = {};

    // --- Shared Helpers ---
    function safeCreateIcons() {
        if (typeof lucide !== 'undefined' && typeof lucide.createIcons === 'function') {
            lucide.createIcons();
        }
    }

    function drawImageCover(targetCtx, source, dx, dy, dw, dh) {
        const srcW = source.videoWidth || source.naturalWidth || source.width || dw;
        const srcH = source.videoHeight || source.naturalHeight || source.height || dh;
        if (!srcW || !srcH) return;

        const srcAspect = srcW / srcH;
        const destAspect = dw / dh;
        let sx = 0, sy = 0, sw = srcW, sh = srcH;
        if (srcAspect > destAspect) {
            sw = srcH * destAspect;
            sx = (srcW - sw) / 2;
        } else {
            sh = srcW / destAspect;
            sy = (srcH - sh) / 2;
        }
        targetCtx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
    }

    // Declarative layout registry (ready to extend with PNG-overlay photo templates)
    // Future template entry can provide:
    //   { label, count, fixedBackground: true, allowDecorations: false,
    //     build(borderThickness) => { width, height, slots: [{ x, y, w, h, radius }], stampY },
    //     overlayImage? }
    const LAYOUT_CONFIGS = {
        collage:    { label: 'Layout A (4 Foto)',     count: 4, cols: 1, rows: 4, photoWidth: 600, photoHeight: 450, bottomSpacing: 95,  stampOffset: 50 },
        layout3v:   { label: 'Layout B (3 Foto)',     count: 3, cols: 1, rows: 3, photoWidth: 600, photoHeight: 450, bottomSpacing: 95,  stampOffset: 50 },
        layout2v:   { label: 'Layout C (2 Foto)',     count: 2, cols: 1, rows: 2, photoWidth: 600, photoHeight: 450, bottomSpacing: 95,  stampOffset: 50 },
        layout6cut: { label: 'Layout D (6 Foto)',     count: 6, cols: 2, rows: 3, photoWidth: 400, photoHeight: 300, bottomSpacing: 90,  stampOffset: 48 },
        filmstrip:  { label: 'Traditional (4 Foto)',  count: 4, cols: 1, rows: 4, photoWidth: 600, photoHeight: 450, bottomSpacing: 95,  stampOffset: 50, fixedBackground: true, drawBackground: drawFilmstripBackground },
        polaroid:   { label: 'Polaroid (1 Foto)',     count: 1, cols: 1, rows: 1, photoWidth: 500, photoHeight: 500, bottomSpacing: 120, stampOffset: 55, compactDecorations: true },
        grid2x2:    { label: 'Square 2x2 (4 Foto)',   count: 4, cols: 2, rows: 2, photoWidth: 400, photoHeight: 300, bottomSpacing: 90,  stampOffset: 48 },
        layout9cut: { label: '9-Cut Grid (9 Foto)',   count: 9, cols: 3, rows: 3, photoWidth: 280, photoHeight: 210, bottomSpacing: 90,  stampOffset: 48 },
        layout2h:   { label: 'Double Wide (2 Foto)',  count: 2, cols: 2, rows: 1, photoWidth: 400, photoHeight: 300, bottomSpacing: 90,  stampOffset: 48, compactDecorations: true },
        cinema:     { label: 'Cinema Wide (1 Foto)',  count: 1, cols: 1, rows: 1, photoWidth: 600, photoHeight: 338, bottomSpacing: 90,  stampOffset: 48, compactDecorations: true },

        // Custom Aura Booth Photo Templates (alpha-cutout PNG overlays drawn over user photos)
        tpl_daily_times: {
            label: 'The Aura Times — Koran (4 Foto)',
            count: 4,
            fileSlug: 'daily_times',
            overlaySrc: 'assets/templates/tpl_daily_times.png',
            fixedBackground: true,
            allowDecorations: false,
            width: 682,
            height: 1024,
            outputScale: 1.5,
            slots: [
                { x: 48, y: 304, w: 284, h: 224 },
                { x: 350, y: 304, w: 284, h: 224 },
                { x: 48, y: 546, w: 284, h: 224 },
                { x: 350, y: 546, w: 284, h: 224 }
            ]
        },
        tpl_breaking_news: {
            label: 'Aura Post — Tabloid (2 Foto)',
            count: 2,
            fileSlug: 'aura_post',
            overlaySrc: 'assets/templates/tpl_breaking_news.png',
            fixedBackground: true,
            allowDecorations: false,
            width: 682,
            height: 1024,
            outputScale: 1.5,
            slots: [
                { x: 48, y: 290, w: 586, h: 292 },
                { x: 48, y: 606, w: 586, h: 292 }
            ]
        },
        tpl_magazine: {
            label: 'Aura Magazine — Cover (1 Foto)',
            count: 1,
            fileSlug: 'aura_magazine',
            overlaySrc: 'assets/templates/tpl_magazine.png',
            fixedBackground: true,
            allowDecorations: false,
            width: 682,
            height: 1024,
            outputScale: 1.5,
            slots: [
                { x: 32, y: 32, w: 618, h: 960 }
            ]
        },
        tpl_about_you: {
            label: 'About You — Koran (1 Foto)',
            count: 1,
            fileSlug: 'about_you',
            overlaySrc: 'assets/templates/tpl_about_you.png',
            fixedBackground: true,
            allowDecorations: false,
            width: 682,
            height: 1024,
            outputScale: 1.5,
            slots: [
                { x: 43, y: 293, w: 596, h: 310 }
            ]
        },
        tpl_best_time: {
            label: 'Best Time — Koran (3 Foto)',
            count: 3,
            fileSlug: 'best_time',
            overlaySrc: 'assets/templates/tpl_best_time.png',
            fixedBackground: true,
            allowDecorations: false,
            width: 682,
            height: 1024,
            outputScale: 1.5,
            slots: [
                { x: 47, y: 313, w: 443, h: 312 },
                { x: 193, y: 711, w: 217, h: 218 },
                { x: 422, y: 711, w: 217, h: 218 }
            ]
        },
        tpl_receipt: {
            label: 'Studio Receipt — Struk (3 Foto)',
            count: 3,
            fileSlug: 'studio_receipt',
            overlaySrc: 'assets/templates/tpl_receipt.png',
            fixedBackground: true,
            allowDecorations: false,
            width: 360,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 38, y: 178, w: 284, h: 200 },
                { x: 38, y: 394, w: 284, h: 200 },
                { x: 38, y: 610, w: 284, h: 200 }
            ]
        },
        tpl_y2k_cam: {
            label: 'Y2K Digicam (4 Foto)',
            count: 4,
            fileSlug: 'y2k_digicam',
            overlaySrc: 'assets/templates/tpl_y2k_cam.png',
            fixedBackground: true,
            allowDecorations: false,
            width: 368,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 42, y: 124, w: 284, h: 186 },
                { x: 42, y: 326, w: 284, h: 186 },
                { x: 42, y: 528, w: 284, h: 186 },
                { x: 42, y: 730, w: 284, h: 186 }
            ]
        },
        tpl_love_letter: {
            label: 'Yours Truly — Postcard (3 Foto)',
            count: 3,
            fileSlug: 'yours_truly',
            overlaySrc: 'assets/templates/tpl_love_letter.png',
            fixedBackground: true,
            allowDecorations: false,
            width: 368,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 42, y: 166, w: 284, h: 208 },
                { x: 42, y: 394, w: 284, h: 208 },
                { x: 42, y: 622, w: 284, h: 208 }
            ]
        },
        tpl_maroon_stamp: {
            label: 'Maroon Stamp (4 Foto)',
            count: 4,
            fileSlug: 'maroon_stamp',
            overlaySrc: 'assets/templates/tpl_maroon_stamp.png',
            fixedBackground: true,
            allowDecorations: false,
            width: 370,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 56, y: 164, w: 259, h: 164 },
                { x: 56, y: 348, w: 259, h: 164 },
                { x: 56, y: 533, w: 259, h: 164 },
                { x: 56, y: 717, w: 259, h: 164 }
            ]
        },
        tpl_archive: {
            label: 'Archive Memory (3 Foto)',
            count: 3,
            fileSlug: 'archive_memory',
            overlaySrc: 'assets/templates/tpl_archive.png',
            fixedBackground: true,
            allowDecorations: false,
            width: 357,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 46, y: 119, w: 265, h: 233 },
                { x: 46, y: 365, w: 265, h: 233 },
                { x: 46, y: 612, w: 265, h: 233 }
            ]
        },
        tpl_crimson_film: {
            label: 'Crimson Film (3 Foto)',
            count: 3,
            fileSlug: 'crimson_film',
            overlaySrc: 'assets/templates/tpl_crimson_film.png',
            fixedBackground: true,
            allowDecorations: false,
            width: 363,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 69, y: 58, w: 231, h: 265 },
                { x: 64, y: 318, w: 242, h: 289 },
                { x: 53, y: 587, w: 246, h: 308 }
            ]
        },
        tpl_memories: {
            label: 'Memories Ticket (3 Foto)',
            count: 3,
            fileSlug: 'memories_ticket',
            overlaySrc: 'assets/templates/tpl_memories.png',
            fixedBackground: true,
            allowDecorations: false,
            width: 307,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 32, y: 223, w: 242, h: 185 },
                { x: 32, y: 416, w: 242, h: 185 },
                { x: 33, y: 609, w: 241, h: 185 }
            ]
        },
        tpl_night_movie: {
            label: 'Night Movie (6 Foto)',
            count: 6,
            fileSlug: 'night_movie',
            overlaySrc: 'assets/templates/tpl_night_movie.png',
            fixedBackground: true,
            allowDecorations: false,
            width: 683,
            height: 1024,
            outputScale: 1.5,
            slots: [
                { x: 43, y: 216, w: 268, h: 194 },
                { x: 43, y: 422, w: 268, h: 208 },
                { x: 43, y: 642, w: 268, h: 208 },
                { x: 378, y: 216, w: 268, h: 193 },
                { x: 378, y: 422, w: 269, h: 208 },
                { x: 378, y: 642, w: 269, h: 208 }
            ]
        }
    };

    function getLayoutConfig(layout) {
        return LAYOUT_CONFIGS[layout] || LAYOUT_CONFIGS.collage;
    }

    function getTemplateImage(layoutKey) {
        const cfg = LAYOUT_CONFIGS[layoutKey];
        if (!cfg || !cfg.overlaySrc) return Promise.resolve(null);
        if (templateImages[layoutKey]) return Promise.resolve(templateImages[layoutKey]);
        if (templateLoadingPromises[layoutKey]) return templateLoadingPromises[layoutKey];

        const promise = new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                templateImages[layoutKey] = img;
                resolve(img);
            };
            img.onerror = (err) => {
                console.error('Gagal memuat overlay template ' + layoutKey + ':', err);
                resolve(null);
            };
            img.src = cfg.overlaySrc;
        }).finally(() => {
            delete templateLoadingPromises[layoutKey];
        });

        templateLoadingPromises[layoutKey] = promise;
        return promise;
    }

    async function ensureActiveTemplateLoaded() {
        const cfg = getLayoutConfig(activeLayout);
        if (!cfg.overlaySrc) return;
        if (templateImages[activeLayout]) return;
        await getTemplateImage(activeLayout);
        refreshEditorPreview();
    }

    function buildLayoutGeometry(layout, borderThickness, radius) {
        const cfg = getLayoutConfig(layout);
        if (Array.isArray(cfg.slots) && cfg.width && cfg.height) {
            const scale = cfg.outputScale || 1;
            return {
                width: Math.round(cfg.width * scale),
                height: Math.round(cfg.height * scale),
                scale,
                slots: cfg.slots.map(s => ({
                    x: s.x * scale,
                    y: s.y * scale,
                    w: s.w * scale,
                    h: s.h * scale
                })),
                stampY: null,
                cfg
            };
        }
        if (typeof cfg.build === 'function') {
            return { ...cfg.build(borderThickness, radius), scale: 1, cfg };
        }
        const gap = borderThickness;
        const width = (cfg.cols * cfg.photoWidth) + ((cfg.cols + 1) * gap);
        const height = (cfg.rows * cfg.photoHeight) + ((cfg.rows + 1) * gap) + cfg.bottomSpacing;
        const slots = [];
        for (let i = 0; i < cfg.count; i++) {
            const row = Math.floor(i / cfg.cols);
            const col = i % cfg.cols;
            slots.push({
                x: gap + col * (cfg.photoWidth + gap),
                y: gap + row * (cfg.photoHeight + gap),
                w: cfg.photoWidth,
                h: cfg.photoHeight,
                radius
            });
        }
        return {
            width,
            height,
            scale: 1,
            slots,
            stampY: height - cfg.stampOffset,
            cfg
        };
    }

    function drawFilmstripBackground(sCtx, totalWidth, totalHeight, borderThickness, slots) {
        sCtx.fillStyle = '#121212';
        sCtx.fillRect(0, 0, totalWidth, totalHeight);

        const sprocketW = 20;
        const sprocketH = 14;
        const leftX = Math.max(5, borderThickness - 23);
        const rightX = totalWidth - leftX - sprocketW;

        sCtx.fillStyle = '#f1f5f9';
        for (let y = 15; y < totalHeight - 15; y += 45) {
            sCtx.beginPath();
            sCtx.roundRect(leftX, y, sprocketW, sprocketH, 3);
            sCtx.roundRect(rightX, y, sprocketW, sprocketH, 3);
            sCtx.fill();
        }

        sCtx.fillStyle = '#f97316';
        sCtx.font = 'bold 9px monospace';
        sCtx.textAlign = 'left';
        slots.forEach((slot, i) => {
            sCtx.fillText('▷ AURA 400', leftX + sprocketW + 6, slot.y + 12);
            sCtx.fillText(`▷ 0${i + 1}`, leftX + sprocketW + 6, slot.y + 26);
        });
    }

    function updateStepperUI() {
        stepperItems.forEach(btn => {
            const target = parseInt(btn.getAttribute('data-step-target'), 10);
            const isActive = target === activeStep;
            const isCompleted = target < activeStep || (target === 3 && capturedFrames.length > 0 && activeStep !== 3);
            btn.classList.toggle('active', isActive);
            btn.classList.toggle('completed', isCompleted);
            if (isActive) {
                btn.setAttribute('aria-current', 'step');
            } else {
                btn.removeAttribute('aria-current');
            }
        });
        if (stepperStep3) {
            stepperStep3.disabled = capturedFrames.length === 0;
        }
    }

    function renderLivePosesStrip(activeIndex = -1) {
        if (!livePosesStrip) return;
        const total = getPhotoCount(activeLayout);
        const showFrames = isCapturing || capturedFrames.length === total;
        livePosesStrip.innerHTML = '';
        for (let i = 0; i < total; i++) {
            const slot = document.createElement('div');
            slot.className = 'live-pose-slot';
            const frame = showFrames ? capturedFrames[i] : null;
            if (frame) {
                slot.classList.add('filled');
                const thumb = document.createElement('img');
                thumb.src = frame.toDataURL('image/jpeg', 0.65);
                thumb.alt = `Pose ${i + 1}`;
                slot.appendChild(thumb);
            } else {
                if (i === activeIndex) slot.classList.add('current');
                slot.textContent = String(i + 1).padStart(2, '0');
            }
            livePosesStrip.appendChild(slot);
        }
        if (livePosesCounter) {
            const filledCount = showFrames ? Math.min(capturedFrames.length, total) : 0;
            livePosesCounter.textContent = `${filledCount} / ${total}`;
        }
    }

    function renderEditorLayoutSwitcher() {
        if (!editorLayoutSwitcher) return;
        const poseCount = capturedFrames.length;
        const matchingKeys = Object.keys(LAYOUT_CONFIGS).filter(k => LAYOUT_CONFIGS[k].count === poseCount);
        editorLayoutSwitcher.innerHTML = '';
        if (editorSwitcherGroup) {
            editorSwitcherGroup.classList.toggle('hidden', matchingKeys.length <= 1);
        }
        matchingKeys.forEach(key => {
            const cfg = LAYOUT_CONFIGS[key];
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'switcher-chip' + (key === activeLayout ? ' active' : '');
            btn.textContent = cfg.label.replace(/\s*\(\d+\s*Foto\)/i, '');
            btn.addEventListener('click', () => {
                activeLayout = key;
                syncSelectedLayoutCard(key);
                updateEditorLayoutUI();
                refreshEditorPreview();
                ensureActiveTemplateLoaded();
            });
            editorLayoutSwitcher.appendChild(btn);
        });
    }

    function syncSelectedLayoutCard(layoutKey) {
        layoutCards.forEach(c => {
            const match = c.getAttribute('data-layout') === layoutKey;
            c.classList.toggle('active', match);
        });
    }

    function updateEditorLayoutUI() {
        const cfg = getLayoutConfig(activeLayout);
        const isFixed = Boolean(cfg.fixedBackground);
        const isTemplate = Boolean(cfg.overlaySrc);
        if (classicCustomizerSections) {
            classicCustomizerSections.classList.toggle('hidden', isTemplate);
        }
        if (frameColorGroup) frameColorGroup.classList.toggle('is-disabled', isFixed && !isTemplate);
        if (framePatternGroup) framePatternGroup.classList.toggle('is-disabled', isFixed && !isTemplate);
        if (stickerThemeGroup) stickerThemeGroup.classList.toggle('is-disabled', isTemplate);
        if (editorActiveTag) {
            editorActiveTag.textContent = `Siap Disimpan • ${cfg.count} Pose`;
        }
        if (fixedBgNote) {
            fixedBgNote.classList.toggle('hidden', !isFixed);
            fixedBgNote.textContent = isTemplate
                ? 'Template siap pakai — kamu tetap bisa ganti filter warna atau pilih template lain di atas tanpa foto ulang.'
                : 'Layout Film Strip memakai latar film gelap tetap; teks, tanggal, film grain, dan stiker tetap bisa diatur.';
        }
        renderEditorLayoutSwitcher();
        updateGifButtonState();
    }

    function updateGifButtonState() {
        if (!downloadGifBtn || isCompilingGif) return;
        const canMakeGif = capturedFrames.length >= 2;
        downloadGifBtn.disabled = !canMakeGif;
        downloadGifBtn.title = canMakeGif
            ? 'Unduh animasi GIF Boomerang dari foto sesi ini'
            : 'GIF memerlukan minimal 2 pose foto';
    }

    // --- Audio Synthesis System (Web Audio API) ---
    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    function playTickSound() {
        if (!soundEnabled) return;
        initAudio();
        try {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(1200, audioCtx.currentTime); // High pitch click
            gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);
            
            osc.start();
            osc.stop(audioCtx.currentTime + 0.08);
        } catch (e) {
            console.error('Audio synthesis failed:', e);
        }
    }

    function playShutterSound() {
        if (!soundEnabled) return;
        initAudio();
        try {
            // White noise generation for mechanical shutter sound
            const bufferSize = audioCtx.sampleRate * 0.35;
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            
            const noiseNode = audioCtx.createBufferSource();
            noiseNode.buffer = buffer;
            
            const filterNode = audioCtx.createBiquadFilter();
            filterNode.type = 'bandpass';
            filterNode.frequency.value = 1000;
            filterNode.Q.value = 2;
            
            const gainNode = audioCtx.createGain();
            gainNode.gain.setValueAtTime(0.4, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
            
            // Retro winding beep sound
            const osc = audioCtx.createOscillator();
            const oscGain = audioCtx.createGain();
            osc.frequency.setValueAtTime(600, audioCtx.currentTime + 0.15);
            oscGain.gain.setValueAtTime(0.05, audioCtx.currentTime + 0.15);
            oscGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
            
            // Connections
            noiseNode.connect(filterNode);
            filterNode.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            osc.connect(oscGain);
            oscGain.connect(audioCtx.destination);
            
            noiseNode.start();
            osc.start(audioCtx.currentTime + 0.15);
            osc.stop(audioCtx.currentTime + 0.35);
        } catch (e) {
            console.error('Audio shutter synthesis failed:', e);
        }
    }

    // --- Wizard Navigation System ---

    // --- Wizard Navigation System ---
    function navigateToStep(stepNum) {
        activeStep = stepNum;
        
        step1.classList.remove('active');
        step2.classList.remove('active');
        step3.classList.remove('active');
        
        if (stepNum === 1) {
            step1.classList.add('active');
            stopCamera();
        } else if (stepNum === 2) {
            step2.classList.add('active');
            liveTargetSlotIndex = 0;
            updateLayoutDetails();
            renderLivePosesStrip(-1);
            renderLiveTemplatePreview();
            if (getLayoutConfig(activeLayout).overlaySrc) {
                getTemplateImage(activeLayout).then(() => {
                    if (activeStep === 2) renderLiveTemplatePreview();
                });
            }
            startCamera();
        } else if (stepNum === 3) {
            step3.classList.add('active');
            stopCamera();
            updateEditorLayoutUI();
            // Trigger compile for the editor view & lazy-load overlay template if needed
            refreshEditorPreview();
            ensureActiveTemplateLoaded();
        }
        updateStepperUI();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function getPhotoCount(layout) {
        return getLayoutConfig(layout).count;
    }

    function getLayoutLabel(layout) {
        return getLayoutConfig(layout).label;
    }

    function updateLayoutDetails() {
        activeLayoutDisplayText.textContent = getLayoutLabel(activeLayout);
        const count = getPhotoCount(activeLayout);
        photoCountBadge.textContent = count;
    }

    function selectLayoutCard(card) {
        const layoutKey = card.getAttribute('data-layout');
        activeLayout = layoutKey;
        syncSelectedLayoutCard(layoutKey);
    }

    // Step 1: Category Filter Tabs
    categoryTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const cat = tab.getAttribute('data-category');
            categoryTabs.forEach(t => {
                const isAct = t === tab;
                t.classList.toggle('active', isAct);
                t.setAttribute('aria-selected', String(isAct));
            });
            layoutCards.forEach(card => {
                const cardCat = card.getAttribute('data-category');
                const show = cat === 'all' || cardCat === cat;
                card.classList.toggle('hidden', !show);
            });
        });
    });

    // Header 3-Step Stepper Navigation
    stepperItems.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = parseInt(btn.getAttribute('data-step-target'), 10);
            if (target === 3 && capturedFrames.length === 0) return;
            if (target === 2) initAudio();
            navigateToStep(target);
        });
    });

    // Step 1: 1-Click Template / Layout Selection -> Go Straight to Camera!
    function launchLayoutToCamera(card) {
        selectLayoutCard(card);
        initAudio();
        navigateToStep(2);
    }

    layoutCards.forEach(card => {
        card.addEventListener('click', () => launchLayoutToCamera(card));
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                launchLayoutToCamera(card);
            }
        });
    });

    // Step 2: Segmented Timer Pills synced with countdownDurationSelect
    countdownSegBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const val = btn.getAttribute('data-countdown');
            countdownSegBtns.forEach(b => {
                const isAct = b === btn;
                b.classList.toggle('active', isAct);
                b.setAttribute('aria-checked', String(isAct));
            });
            if (countdownDurationSelect) {
                countdownDurationSelect.value = val;
            }
        });
    });

    backToLayoutBtn.addEventListener('click', () => {
        navigateToStep(1);
    });

    if (retakeCameraBtn) {
        retakeCameraBtn.addEventListener('click', () => {
            initAudio();
            navigateToStep(2);
        });
    }

    // Logo home click
    document.getElementById('logo-home').addEventListener('click', () => {
        navigateToStep(1);
    });

    // --- Camera Control and Feeds ---
    function cancelCapture() {
        if (!isCapturing && captureIndicator.classList.contains('hidden') && countdownOverlay.classList.contains('hidden')) {
            return;
        }
        captureSessionId++;
        isCapturing = false;
        countdownOverlay.classList.add('hidden');
        flashOverlay.classList.remove('flash-active');
        captureIndicator.classList.add('hidden');
        if (cancelCaptureBtn) {
            cancelCaptureBtn.classList.add('hidden');
        }
        if (streamActive) {
            captureBtn.removeAttribute('disabled');
        }
    }

    function setupWebcamCanvas(stream) {
        if (cameraStream !== stream) {
            cameraStream = stream;
        }
        streamActive = true;
        document.getElementById('camera-placeholder').classList.add('hidden');
        gridHelper.classList.remove('hidden');
        if (!isCapturing) {
            captureBtn.removeAttribute('disabled');
        }
        
        canvas.width = 640;
        canvas.height = 480;
        
        loadCameraDevices();
        if (renderLoopId === null) {
            renderLoop();
        }
    }

    async function startCamera() {
        const requestId = ++cameraRequestId;
        cancelCapture();
        const placeholderP = document.getElementById('camera-placeholder').querySelector('p');
        if (placeholderP) {
            placeholderP.style.color = '#cbd5e1';
            placeholderP.textContent = '';
            const statusSpan = document.createElement('span');
            statusSpan.style.color = '#f472b6';
            statusSpan.style.fontWeight = '600';
            statusSpan.textContent = 'Menghubungkan ke kamera...';
            placeholderP.appendChild(statusSpan);
            placeholderP.appendChild(document.createElement('br'));
            placeholderP.appendChild(document.createTextNode('Silakan izinkan akses jika browser Anda memunculkan dialog konfirmasi di atas.'));
        }
        
        let pendingStream = null;
        let timeoutId = null;
        
        try {
            if (renderLoopId !== null) {
                cancelAnimationFrame(renderLoopId);
                renderLoopId = null;
            }
            if (cameraStream) {
                cameraStream.getTracks().forEach(track => track.stop());
                cameraStream = null;
            }
            video.onloadedmetadata = null;
            video.srcObject = null;
            streamActive = false;
            
            const constraints = {
                video: selectedDeviceId ? { deviceId: { exact: selectedDeviceId } } : true,
                audio: false
            };
            
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error("API getUserMedia tidak didukung pada browser ini (pastikan koneksi aman HTTPS/localhost)");
            }
            
            // Wait for user permission & stream acquisition FIRST (no premature timeout while user decides)
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            
            // Abort if user navigated away or triggered a newer camera request while waiting for permission
            if (requestId !== cameraRequestId || activeStep !== 2) {
                stream.getTracks().forEach(track => track.stop());
                return;
            }
            
            pendingStream = stream;
            video.srcObject = stream;
            
            // Start 5-second timeout ONLY after permission is granted and we wait for video frames
            await new Promise((resolve, reject) => {
                let settled = false;
                const finish = (err) => {
                    if (settled) return;
                    settled = true;
                    if (timeoutId !== null) {
                        clearTimeout(timeoutId);
                        timeoutId = null;
                    }
                    video.onloadedmetadata = null;
                    if (err) {
                        reject(err);
                    } else {
                        resolve();
                    }
                };
                
                timeoutId = setTimeout(() => {
                    const err = new Error("Batas waktu habis (Timeout 5 detik). Kamera berhasil dibuka oleh browser, tetapi perangkat keras kamera tidak mengirimkan data gambar. Kamera kemungkinan sedang dikunci oleh aplikasi lain (seperti Zoom, Discord, OBS, browser lain) atau driver kamera Anda hang.");
                    err.name = "TimeoutError";
                    finish(err);
                }, 5000);
                
                const onReady = () => {
                    if (requestId !== cameraRequestId || activeStep !== 2) {
                        finish();
                        return;
                    }
                    setupWebcamCanvas(stream);
                    finish();
                };
                
                if (video.readyState >= 2) {
                    onReady();
                } else {
                    video.onloadedmetadata = onReady;
                }
                
                video.play().then(() => {
                    if (video.readyState >= 2) {
                        onReady();
                    }
                }).catch(err => {
                    console.warn("Video play failed or blocked: ", err);
                    if (requestId === cameraRequestId && activeStep === 2) {
                        setupWebcamCanvas(stream);
                    }
                    finish();
                });
            });
            
            if (requestId !== cameraRequestId || activeStep !== 2) {
                stream.getTracks().forEach(track => track.stop());
                if (cameraStream === stream) {
                    cameraStream = null;
                }
                return;
            }
            pendingStream = null;
        } catch (err) {
            if (timeoutId !== null) {
                clearTimeout(timeoutId);
                timeoutId = null;
            }
            if (pendingStream) {
                pendingStream.getTracks().forEach(track => track.stop());
                pendingStream = null;
            }
            if (requestId !== cameraRequestId) {
                return;
            }
            console.error('Kamera gagal diakses: ', err);
            if (placeholderP) {
                placeholderP.style.color = '#fca5a5';
                placeholderP.textContent = '';
                const strong = document.createElement('strong');
                strong.textContent = 'Gagal terhubung ke kamera:';
                placeholderP.appendChild(strong);
                placeholderP.appendChild(document.createElement('br'));
                placeholderP.appendChild(document.createTextNode(`Error: ${err.name || 'Error'} - ${err.message || 'Tidak diketahui'}`));
                placeholderP.appendChild(document.createElement('br'));
                placeholderP.appendChild(document.createElement('br'));
                placeholderP.appendChild(document.createTextNode('Jika kamera sedang dibuka oleh aplikasi lain (seperti Zoom, Discord, OBS, atau tab browser lain), silakan tutup aplikasi tersebut terlebih dahulu.'));
            }
            if (cameraStream) {
                cameraStream.getTracks().forEach(track => track.stop());
                cameraStream = null;
            }
            video.onloadedmetadata = null;
            video.srcObject = null;
            streamActive = false;
        }
    }

    function stopCamera() {
        cameraRequestId++;
        cancelCapture();
        streamActive = false;
        if (renderLoopId !== null) {
            cancelAnimationFrame(renderLoopId);
            renderLoopId = null;
        }
        if (cameraStream) {
            cameraStream.getTracks().forEach(track => track.stop());
            cameraStream = null;
        }
        video.onloadedmetadata = null;
        video.srcObject = null;
        document.getElementById('camera-placeholder').classList.remove('hidden');
        gridHelper.classList.add('hidden');
        captureBtn.setAttribute('disabled', 'true');
    }

    startCameraBtn.addEventListener('click', () => {
        initAudio();
        startCamera();
    });

    if (cameraSelect) {
        cameraSelect.addEventListener('change', (e) => {
            selectedDeviceId = e.target.value;
            startCamera();
        });
    }

    if (mirrorToggleBtn) {
        mirrorToggleBtn.addEventListener('click', () => {
            mirrorEnabled = !mirrorEnabled;
            mirrorToggleBtn.classList.toggle('active', mirrorEnabled);
            mirrorToggleBtn.setAttribute('aria-pressed', String(mirrorEnabled));
            video.classList.toggle('unmirrored', !mirrorEnabled);
            canvas.classList.toggle('unmirrored', !mirrorEnabled);
        });
    }

    if (muteToggleBtn) {
        muteToggleBtn.addEventListener('click', () => {
            soundEnabled = !soundEnabled;
            muteToggleBtn.classList.toggle('active', soundEnabled);
            muteToggleBtn.setAttribute('aria-pressed', String(soundEnabled));
            muteToggleBtn.textContent = '';
            const icon = document.createElement('i');
            icon.setAttribute('data-lucide', soundEnabled ? 'volume-2' : 'volume-x');
            const label = document.createElement('span');
            label.textContent = soundEnabled ? 'Suara' : 'Bisu';
            muteToggleBtn.appendChild(icon);
            muteToggleBtn.appendChild(document.createTextNode(' '));
            muteToggleBtn.appendChild(label);
            safeCreateIcons();
        });
    }

    if (cancelCaptureBtn) {
        cancelCaptureBtn.addEventListener('click', () => {
            cancelCapture();
            capturedFrames = [];
            liveTargetSlotIndex = 0;
            renderLivePosesStrip(-1);
            renderLiveTemplatePreview();
            updateStepperUI();
        });
    }

    function openUploadPicker() {
        if (uploadPhotosInput) {
            uploadPhotosInput.click();
        }
    }

    if (uploadPhotosBtn) {
        uploadPhotosBtn.addEventListener('click', openUploadPicker);
    }
    if (placeholderUploadBtn) {
        placeholderUploadBtn.addEventListener('click', openUploadPicker);
    }

    if (uploadPhotosInput) {
        uploadPhotosInput.addEventListener('change', async (e) => {
            const files = Array.from(e.target.files || []).filter(f => f.type.startsWith('image/'));
            uploadPhotosInput.value = '';
            if (files.length === 0) return;

            const needed = getPhotoCount(activeLayout);
            const loadedImgs = [];
            for (const file of files.slice(0, needed)) {
                try {
                    const img = await new Promise((resolve, reject) => {
                        const url = URL.createObjectURL(file);
                        const image = new Image();
                        image.onload = () => {
                            URL.revokeObjectURL(url);
                            resolve(image);
                        };
                        image.onerror = () => {
                            URL.revokeObjectURL(url);
                            reject(new Error('Gagal membaca gambar'));
                        };
                        image.src = url;
                    });
                    loadedImgs.push(img);
                } catch (err) {
                    console.warn('Skipping unreadable image file:', file.name, err);
                }
            }

            if (loadedImgs.length === 0) {
                alert('Tidak ada gambar valid yang bisa dimuat.');
                return;
            }

            capturedFrames = [];
            const maxDim = 1280;
            for (let i = 0; i < needed; i++) {
                const srcImg = loadedImgs[i % loadedImgs.length];
                // Preserve original aspect ratio up to 1280px so layout slots crop only once
                const srcW = srcImg.naturalWidth || srcImg.width;
                const srcH = srcImg.naturalHeight || srcImg.height;
                const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = Math.max(1, Math.round(srcW * scale));
                tempCanvas.height = Math.max(1, Math.round(srcH * scale));
                const tempCtx = tempCanvas.getContext('2d');
                // Store raw unfiltered frame so filters can be changed non-destructively in Step 3
                tempCtx.drawImage(srcImg, 0, 0, tempCanvas.width, tempCanvas.height);
                capturedFrames.push(tempCanvas);
            }

            cancelCapture();
            currentSessionGalleryId = Date.now();
            clearEditorStickers();
            navigateToStep(3);
        });
    }

    async function loadCameraDevices() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const videoDevices = devices.filter(device => device.kind === 'videoinput');
            
            if (!cameraSelect) return;
            
            const currentVal = cameraSelect.value;
            cameraSelect.innerHTML = '';
            
            if (videoDevices.length === 0) {
                cameraSelect.innerHTML = '<option value="">No Camera Found</option>';
                return;
            }
            
            videoDevices.forEach((device, index) => {
                const option = document.createElement('option');
                option.value = device.deviceId;
                option.textContent = device.label || `Camera ${index + 1}`;
                if (device.deviceId === currentVal || (currentVal === "" && index === 0)) {
                    option.selected = true;
                }
                cameraSelect.appendChild(option);
            });
        } catch (e) {
            console.error("Gagal mendeteksi kamera:", e);
        }
    }

    // Render loop apply webcam filter real-time + live template slot preview
    function renderLoop() {
        if (!streamActive || activeStep !== 2) {
            renderLoopId = null;
            return;
        }
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.filter = getCanvasFilterString(activeFilter);
        
        // Aspect ratio cover cropping logic to prevent squishing (especially on mobile portrait cameras)
        drawImageCover(ctx, video, 0, 0, canvas.width, canvas.height);

        // Refresh live template preview canvas at ~30fps so chosen template shows live video inside active slot
        liveTemplateFrameTick++;
        if (liveTemplateFrameTick % 2 === 0) {
            renderLiveTemplatePreview();
        }
        
        renderLoopId = requestAnimationFrame(renderLoop);
    }

    function renderLiveTemplatePreview() {
        if (!liveTemplateCanvas) return;
        const total = getPhotoCount(activeLayout);
        const showFrames = isCapturing || capturedFrames.length === total;
        const activeFrames = showFrames ? capturedFrames : [];
        const liveIdx = isCapturing
            ? Math.min(liveTargetSlotIndex, total - 1)
            : (showFrames ? -1 : 0);

        if (liveTemplateSlotLabel) {
            if (showFrames && !isCapturing) {
                liveTemplateSlotLabel.textContent = `${total} / ${total} SELESAI`;
            } else {
                const slotNum = Math.min((liveIdx >= 0 ? liveIdx : 0) + 1, total);
                liveTemplateSlotLabel.textContent = `SLOT ${String(slotNum).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
            }
        }

        renderCollageToCanvas(activeFrames, {
            targetCanvas: liveTemplateCanvas,
            maxWidth: 340,
            maxHeight: 520,
            liveVideoSlotIndex: (streamActive && video.readyState >= 2) ? liveIdx : -1,
            showPlaceholders: true,
            skipGrain: true
        });
    }

    function getCanvasFilterString(filter) {
        switch(filter) {
            case 'mono':
                return 'grayscale(100%) contrast(125%) brightness(95%)';
            case 'traditional':
                return 'contrast(108%) saturate(120%) sepia(12%) brightness(105%)';
            case 'sepia':
                return 'sepia(80%) contrast(110%) brightness(92%) saturate(85%)';
            case 'vintage':
                return 'sepia(35%) contrast(90%) brightness(96%) saturate(85%) hue-rotate(-8deg)';
            case 'soft':
                return 'brightness(108%) contrast(92%) saturate(90%) sepia(8%)';
            case 'noir':
                return 'grayscale(100%) contrast(150%) brightness(80%)';
            case 'vivid':
                return 'contrast(115%) saturate(160%) brightness(102%)';
            case 'normal':
            default:
                return 'none';
        }
    }

    function setActiveFilter(filter) {
        activeFilter = filter || 'normal';
        document.querySelectorAll('.filter-btn').forEach(b => {
            const match = b.getAttribute('data-filter') === activeFilter;
            b.classList.toggle('active', match);
            b.setAttribute('aria-pressed', String(match));
        });
        editorFilterPills.forEach(p => {
            p.classList.toggle('active', p.getAttribute('data-filter') === activeFilter);
        });
        if (activeStep === 2) {
            renderLiveTemplatePreview();
        } else if (activeStep === 3 && capturedFrames.length > 0) {
            refreshEditorPreview();
        }
    }

    // Unified Filter Buttons selector (covers both Step 2 & Step 3 portrait swatches)
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            setActiveFilter(e.currentTarget.getAttribute('data-filter'));
        });
    });

    // --- Capture Sequence Execution ---
    captureBtn.addEventListener('click', async () => {
        if (isCapturing || !streamActive) return;
        const sessionId = ++captureSessionId;
        isCapturing = true;
        captureBtn.setAttribute('disabled', 'true');
        if (cancelCaptureBtn) {
            cancelCaptureBtn.classList.remove('hidden');
        }
        capturedFrames = [];
        liveTargetSlotIndex = 0;
        renderLivePosesStrip(0);
        renderLiveTemplatePreview();
        
        initAudio();
        
        const photoCount = getPhotoCount(activeLayout);
        const countdownSeconds = parseInt(countdownDurationSelect.value) || 3;
        
        captureIndicator.classList.remove('hidden');
        
        for (let i = 0; i < photoCount; i++) {
            if (sessionId !== captureSessionId || !streamActive || activeStep !== 2) return;
            liveTargetSlotIndex = i;
            renderLivePosesStrip(i);
            renderLiveTemplatePreview();
            indicatorText.textContent = `Mengambil Foto ${i + 1}/${photoCount}`;
            
            // Countdown beep loop
            countdownOverlay.classList.remove('hidden');
            for (let count = countdownSeconds; count > 0; count--) {
                if (sessionId !== captureSessionId || !streamActive || activeStep !== 2) return;
                countdownNumber.classList.remove('smile-text');
                countdownNumber.textContent = count;
                
                // Force animation restart on each tick
                countdownNumber.style.animation = 'none';
                void countdownNumber.offsetWidth; // trigger reflow
                countdownNumber.style.animation = 'countdownScale 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) forwards';
                
                playTickSound();
                await delay(1000);
            }
            if (sessionId !== captureSessionId || !streamActive || activeStep !== 2) return;
            
            countdownNumber.classList.add('smile-text');
            countdownNumber.textContent = "SMILE!";
            
            countdownNumber.style.animation = 'none';
            void countdownNumber.offsetWidth; // trigger reflow
            countdownNumber.style.animation = 'smilePop 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards';
            
            await delay(600); // slightly longer pause for smile
            if (sessionId !== captureSessionId || !streamActive || activeStep !== 2) return;
            countdownOverlay.classList.add('hidden');
            
            // Flash and Capture sound triggers
            flashOverlay.classList.add('flash-active');
            playShutterSound();
            
            const frame = captureFrameFromVideo();
            capturedFrames.push(frame);
            liveTargetSlotIndex = i + 1;
            renderLivePosesStrip(i + 1);
            renderLiveTemplatePreview();
            
            await delay(400);
            if (sessionId !== captureSessionId || !streamActive || activeStep !== 2) return;
            flashOverlay.classList.remove('flash-active');
            
            if (i < photoCount - 1) {
                await delay(1200); // 1.2s delay before starting the next count
            }
        }
        if (sessionId !== captureSessionId || activeStep !== 2) return;
        
        captureIndicator.classList.add('hidden');
        if (cancelCaptureBtn) {
            cancelCaptureBtn.classList.add('hidden');
        }
        isCapturing = false;
        captureBtn.removeAttribute('disabled');
        
        currentSessionGalleryId = Date.now();
        clearEditorStickers();
        
        // Go straight to Studio Editor (Step 3)
        navigateToStep(3);
    });

    function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function captureFrameFromVideo() {
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = 640;
        tempCanvas.height = 480;
        const tempCtx = tempCanvas.getContext('2d');
        
        // Selfie mirror scale (respect user mirror toggle)
        if (mirrorEnabled) {
            tempCtx.translate(tempCanvas.width, 0);
            tempCtx.scale(-1, 1);
        }
        
        // Store raw unfiltered frame so Step 3 filter switcher works non-destructively
        drawImageCover(tempCtx, video, 0, 0, tempCanvas.width, tempCanvas.height);
        
        return tempCanvas;
    }

    // --- Studio Editor re-rendering logic ---
    function refreshEditorPreview() {
        if (capturedFrames.length === 0) return;
        const compiledUrl = compileCollage(capturedFrames);
        compiledPreviewImg.src = compiledUrl;
    }

    // Listen to changes on customizer controls to refresh canvas immediately
    borderThicknessInput.addEventListener('input', () => {
        const val = borderThicknessInput.value;
        if (val < 20) borderValLabel.textContent = 'S';
        else if (val < 30) borderValLabel.textContent = 'M';
        else borderValLabel.textContent = 'L';
        refreshEditorPreview();
    });

    cornerRadiusInput.addEventListener('input', () => {
        const val = cornerRadiusInput.value;
        if (val == 0) radiusValLabel.textContent = 'Kotak';
        else if (val < 10) radiusValLabel.textContent = 'Sedang';
        else radiusValLabel.textContent = 'Bulat';
        refreshEditorPreview();
    });

    stampTextInput.addEventListener('input', refreshEditorPreview);
    showDateCheckbox.addEventListener('change', refreshEditorPreview);
    applyGrainCheckbox.addEventListener('change', refreshEditorPreview);

    // Sticker theme preset selections
    const stickerThemeBtns = document.querySelectorAll('.sticker-theme-btn');
    stickerThemeBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            stickerThemeBtns.forEach(b => b.classList.remove('active'));
            const target = e.currentTarget;
            target.classList.add('active');
            activeStickerTheme = target.getAttribute('data-theme');
            
            // Enforce stamp input to always display AURA BOOTH
            stampTextInput.value = "AURA BOOTH";
            showDateCheckbox.checked = true;
            
            // Auto apply theme colors for a matching visual look
            if (activeStickerTheme === 'doraemon') {
                activeFramePreset = 'custom';
                customColor = '#38bdf8';
                colorHexLabel.textContent = '#38BDF8';
                customColorInput.value = '#38bdf8';
                framePresetBtns.forEach(b => b.classList.remove('active'));
            } else if (activeStickerTheme === 'masha') {
                activeFramePreset = 'custom';
                customColor = '#16a34a';
                colorHexLabel.textContent = '#16A34A';
                customColorInput.value = '#16a34a';
                framePresetBtns.forEach(b => b.classList.remove('active'));
            } else if (activeStickerTheme === 'arcade') {
                activeFramePreset = 'custom';
                customColor = '#4c1d95';
                colorHexLabel.textContent = '#4C1D95';
                customColorInput.value = '#4c1d95';
                framePresetBtns.forEach(b => b.classList.remove('active'));
            } else if (activeStickerTheme === 'cosmic') {
                activeFramePreset = 'custom';
                customColor = '#7c3aed';
                colorHexLabel.textContent = '#7C3AED';
                customColorInput.value = '#7c3aed';
                framePresetBtns.forEach(b => b.classList.remove('active'));
            } else if (activeStickerTheme === 'girlypop') {
                activeFramePreset = 'pink';
                customColor = null;
                framePresetBtns.forEach(b => {
                    if (b.getAttribute('data-frame') === 'pink') b.classList.add('active');
                    else b.classList.remove('active');
                });
            } else if (activeStickerTheme === 'sanrio') {
                activeFramePreset = 'custom';
                customColor = '#f5d0fe'; // light pastel violet/pink
                colorHexLabel.textContent = '#F5D0FE';
                customColorInput.value = '#f5d0fe';
                framePresetBtns.forEach(b => b.classList.remove('active'));
            } else if (activeStickerTheme === 'none') {
                activeFramePreset = 'white';
                customColor = null;
                framePresetBtns.forEach(b => {
                    if (b.getAttribute('data-frame') === 'white') b.classList.add('active');
                    else b.classList.remove('active');
                });
            }
            
            // Load theme image assets dynamically if needed
            if (['doraemon', 'masha', 'arcade', 'cosmic', 'girlypop', 'sanrio'].includes(activeStickerTheme)) {
                getThemeImage(activeStickerTheme).then(() => {
                    refreshEditorPreview();
                });
            } else {
                refreshEditorPreview();
            }
        });
    });

    // Frame preset selections
    framePresetBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            framePresetBtns.forEach(b => b.classList.remove('active'));
            const target = e.currentTarget;
            target.classList.add('active');
            activeFramePreset = target.getAttribute('data-frame');
            
            customColor = null;
            refreshEditorPreview();
        });
    });

    // Pattern presets selections
    const patternPresetBtns = document.querySelectorAll('.pattern-preset-btn');
    patternPresetBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            patternPresetBtns.forEach(b => b.classList.remove('active'));
            const target = e.currentTarget;
            target.classList.add('active');
            activePattern = target.getAttribute('data-pattern');
            refreshEditorPreview();
        });
    });

    // Custom Color picker
    customColorInput.addEventListener('input', (e) => {
        customColor = e.target.value;
        colorHexLabel.textContent = customColor.toUpperCase();
        
        framePresetBtns.forEach(b => b.classList.remove('active'));
        activeFramePreset = 'custom';
        refreshEditorPreview();
    });

    // PNG design overlay upload details
    uploadTriggerBtn.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.onload = () => {
                    customFrameImage = img;
                    uploadFilename.textContent = file.name;
                    uploadStatus.classList.remove('hidden');
                    uploadTriggerBtn.innerHTML = '<i data-lucide="check"></i> Frame Loaded';
                    safeCreateIcons();
                    refreshEditorPreview();
                };
                img.src = event.target.result;
            };
            reader.readAsDataURL(file);
        }
    });

    clearUploadBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        customFrameImage = null;
        fileInput.value = '';
        uploadStatus.classList.add('hidden');
        uploadTriggerBtn.innerHTML = '<i data-lucide="upload-cloud"></i> Upload Frame PNG';
        safeCreateIcons();
        refreshEditorPreview();
    });

    // --- Unified Collage & Template Renderer (powers Step 2 Live Preview, Step 3 Export, and Template GIF!) ---
    function renderCollageToCanvas(frames, options = {}) {
        const borderThickness = parseInt(borderThicknessInput.value) || 26;
        const radius = parseInt(cornerRadiusInput.value);
        const defaultRadius = Number.isNaN(radius) ? 8 : radius;
        const hasDate = showDateCheckbox.checked;
        let stampText = stampTextInput.value.trim().toUpperCase();
        if (!stampText) {
            stampText = activeLayout === 'filmstrip' ? 'KODAK FILM' : 'AURA BOOTH';
        }

        const { width: totalWidth, height: totalHeight, scale = 1, slots, stampY, cfg } = buildLayoutGeometry(activeLayout, borderThickness, defaultRadius);

        // Compute optional downscale (for Step 2 live preview or fast crisp GIFs)
        let drawScale = 1;
        if (options.maxWidth || options.maxHeight) {
            const sx = options.maxWidth ? options.maxWidth / totalWidth : 1;
            const sy = options.maxHeight ? options.maxHeight / totalHeight : 1;
            drawScale = Math.min(1, sx, sy);
        }
        let outW = options.targetWidth || Math.max(2, Math.round(totalWidth * drawScale));
        let outH = options.targetHeight || Math.max(2, Math.round(totalHeight * drawScale));
        if (options.evenDimensions) {
            outW = Math.max(2, Math.round(outW / 2) * 2);
            outH = Math.max(2, Math.round(outH / 2) * 2);
        }
        const scaleX = outW / totalWidth;
        const scaleY = outH / totalHeight;

        const stripCanvas = options.targetCanvas || document.createElement('canvas');
        if (stripCanvas.width !== outW) stripCanvas.width = outW;
        if (stripCanvas.height !== outH) stripCanvas.height = outH;
        const sCtx = stripCanvas.getContext('2d');

        sCtx.save();
        sCtx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

        const isOverlayTemplate = Boolean(cfg.overlaySrc);
        if (isOverlayTemplate) {
            // Solid white base prevents dark edge bleed on JPEG/GIF export
            sCtx.fillStyle = '#ffffff';
            sCtx.fillRect(0, 0, totalWidth, totalHeight);
        } else if (typeof cfg.drawBackground === 'function') {
            cfg.drawBackground(sCtx, totalWidth, totalHeight, borderThickness, slots);
        } else {
            drawFrameBackground(sCtx, totalWidth, totalHeight);
        }

        const bleed = isOverlayTemplate ? Math.ceil(2 * scale) : 0;
        const filterStr = getCanvasFilterString(activeFilter);
        const liveSlot = typeof options.liveVideoSlotIndex === 'number' ? options.liveVideoSlotIndex : -1;

        slots.forEach((slot, i) => {
            const frame = frames[i];
            const isLiveHere = !frame && i === liveSlot && streamActive && video.readyState >= 2;
            const dx = slot.x - bleed;
            const dy = slot.y - bleed;
            const dw = slot.w + (bleed * 2);
            const dh = slot.h + (bleed * 2);

            sCtx.save();
            if (!isOverlayTemplate) {
                sCtx.beginPath();
                sCtx.roundRect(slot.x, slot.y, slot.w, slot.h, slot.radius ?? defaultRadius);
                sCtx.clip();
            }

            if (frame) {
                sCtx.filter = filterStr;
                drawImageCover(sCtx, frame, dx, dy, dw, dh);
            } else if (isLiveHere) {
                sCtx.filter = filterStr;
                if (mirrorEnabled) {
                    sCtx.translate(dx + dw, dy);
                    sCtx.scale(-1, 1);
                    drawImageCover(sCtx, video, 0, 0, dw, dh);
                } else {
                    drawImageCover(sCtx, video, dx, dy, dw, dh);
                }
            } else if (options.showPlaceholders) {
                sCtx.fillStyle = '#e6e0d6';
                sCtx.fillRect(dx, dy, dw, dh);
                sCtx.fillStyle = '#867f77';
                sCtx.textAlign = 'center';
                sCtx.textBaseline = 'middle';
                const labelSize = Math.max(18, Math.round(Math.min(slot.w, slot.h) * 0.14));
                sCtx.font = `600 ${labelSize}px "JetBrains Mono", monospace`;
                sCtx.fillText(`POSE ${String(i + 1).padStart(2, '0')}`, slot.x + slot.w / 2, slot.y + slot.h / 2);
            }
            sCtx.restore();
        });

        if (typeof stampY === 'number') {
            drawStamp(sCtx, totalWidth, stampY, stampText, hasDate);
        }

        // Draw Stickers Theme Overlays (respect layout flag for custom templates)
        if (!isOverlayTemplate && activeStickerTheme !== 'none' && cfg.allowDecorations !== false) {
            drawAestheticThemeDecorations(sCtx, totalWidth, totalHeight, slots, cfg);
        }

        // Overlay built-in template PNG on top so corners, brackets, and tilted film masks stay sharp
        const templateOverlayImg = cfg.overlayImage || (isOverlayTemplate ? templateImages[activeLayout] : null);
        if (templateOverlayImg) {
            sCtx.drawImage(templateOverlayImg, 0, 0, totalWidth, totalHeight);
        }

        // Overlay custom transparent PNG design if uploaded
        if (customFrameImage) {
            sCtx.drawImage(customFrameImage, 0, 0, totalWidth, totalHeight);
        }

        // Optional highlight border around active live slot in Step 2 preview
        if (liveSlot >= 0 && slots[liveSlot] && options.showPlaceholders) {
            const sl = slots[liveSlot];
            sCtx.save();
            sCtx.strokeStyle = '#d94f30';
            sCtx.lineWidth = Math.max(3, Math.round(4 * scale));
            sCtx.strokeRect(sl.x + 2, sl.y + 2, sl.w - 4, sl.h - 4);
            sCtx.restore();
        }

        // Optional placed emoji stickers overlay (used for Template GIF export)
        if (options.drawPlacedStickers && placedStickers.length > 0 && previewContainer) {
            const previewRect = previewContainer.getBoundingClientRect();
            const scaleFactor = previewRect.width > 0 ? totalWidth / previewRect.width : 1;
            placedStickers.forEach(sticker => {
                sCtx.save();
                sCtx.translate(sticker.x * totalWidth, sticker.y * totalHeight);
                sCtx.textAlign = 'center';
                sCtx.textBaseline = 'middle';
                sCtx.font = `${sticker.size * scaleFactor}px Arial`;
                sCtx.fillText(sticker.emoji, 0, 0);
                sCtx.restore();
            });
        }

        sCtx.restore();

        // Apply grain filter noise only on full exports (skip during 30fps live preview or GIF)
        if (!options.skipGrain && applyGrainCheckbox.checked) {
            const imgData = sCtx.getImageData(0, 0, outW, outH);
            const data = imgData.data;
            const strength = 18;
            for (let i = 0; i < data.length; i += 4) {
                const noise = (Math.random() - 0.5) * strength;
                data[i] = Math.min(255, Math.max(0, data[i] + noise));
                data[i+1] = Math.min(255, Math.max(0, data[i+1] + noise));
                data[i+2] = Math.min(255, Math.max(0, data[i+2] + noise));
            }
            sCtx.putImageData(imgData, 0, 0);
        }

        return stripCanvas;
    }

    function compileCollage(frames) {
        const stripCanvas = renderCollageToCanvas(frames);
        return stripCanvas.toDataURL('image/jpeg', 0.9);
    }

    function drawAestheticThemeDecorations(sCtx, totalWidth, totalHeight, photoCoords, cfg) {
        if (photoCoords.length === 0) return;
        
        sCtx.save();
        
        // Draw border details (clouds, daisies, stars)
        drawThemeFrameBackgroundDetails(sCtx, totalWidth, totalHeight);
        
        const themeImg = themeImages[activeStickerTheme];
        if (!themeImg) {
            sCtx.restore();
            return;
        }
        
        const sw = themeImg.width / 2;
        const sh = themeImg.height / 2;
        
        const p1 = photoCoords[0]; // first photo
        const pLast = photoCoords[photoCoords.length - 1]; // last photo
        const borderThickness = parseInt(borderThicknessInput.value) || 26;
        const isCompact = Boolean(cfg && cfg.compactDecorations);
        const qx = (activeStickerTheme === 'doraemon' || activeStickerTheme === 'sanrio') ? 0 : sw;
        const qy = sh;

        if (isCompact) {
            // Two well-spaced corner stickers for short/wide layouts (polaroid, cinema, layout2h)
            const cornerSize = Math.round(Math.min(p1.w, p1.h) * 0.24);
            drawPeekingSticker(sCtx, themeImg, 0, 0, sw, sh, borderThickness - cornerSize * 0.25, p1.y - cornerSize * 0.15, cornerSize, -8, totalWidth);
            drawPeekingSticker(sCtx, themeImg, qx, qy, sw, sh, totalWidth - borderThickness - cornerSize * 0.8, pLast.y + pLast.h - cornerSize * 0.72, cornerSize, 7, totalWidth);
            sCtx.restore();
            return;
        }
        
        // Sticker 1: Left character (Top-Left quadrant 0) peeking from outer Left border (Top)
        const size1 = Math.round(p1.w * 0.24);
        drawPeekingSticker(sCtx, themeImg, 0, 0, sw, sh, borderThickness - size1 * 0.45, p1.y + p1.h * 0.05, size1, -6, totalWidth);
        
        // Sticker 2: Top-Right accessory (Bottom-Right quadrant 3) sitting at the top-right corner of the first photo
        const size2 = Math.round(p1.w * 0.16);
        drawPeekingSticker(sCtx, themeImg, sw, sh, sw, sh, totalWidth - borderThickness - size2 * 0.85, p1.y + 10, size2, 12, totalWidth);
        
        // Sticker 3: Right character (Top-Right quadrant 1) peeking from outer Right border (Middle)
        const size3 = Math.round(p1.w * 0.23);
        const middleY = totalHeight * 0.45;
        drawPeekingSticker(sCtx, themeImg, sw, 0, sw, sh, totalWidth - borderThickness - size3 * 0.55, middleY, size3, 8, totalWidth);
        
        // Sticker 4: Bottom-Left character (Top-Left quadrant 0) peeking from Left border of the bottom area (only for tall layouts)
        if (photoCoords.length > 2) {
            const size4 = Math.round(p1.w * 0.22);
            drawPeekingSticker(sCtx, themeImg, 0, 0, sw, sh, borderThickness - size4 * 0.45, pLast.y + pLast.h * 0.05, size4, -8, totalWidth);
        }
        
        // Sticker 5: Bottom-Right accessory sitting in the bottom-right corner of the last photo
        const size5 = Math.round(pLast.w * 0.18);
        drawPeekingSticker(sCtx, themeImg, qx, qy, sw, sh, totalWidth - borderThickness - size5 * 0.85, pLast.y + pLast.h - size5 * 0.85, size5, 6, totalWidth);
        
        sCtx.restore();
    }

    function drawPeekingSticker(sCtx, img, sx, sy, sw, sh, dx, dy, size, degrees, totalWidth) {
        // Clamp the draw coordinates to keep the sticker fully inside the canvas boundaries
        const clampedDx = Math.max(5, Math.min(dx, totalWidth - size - 5));
        
        sCtx.save();
        sCtx.translate(clampedDx + size / 2, dy + size / 2);
        sCtx.rotate((degrees * Math.PI) / 180);
        sCtx.drawImage(img, sx, sy, sw, sh, -size / 2, -size / 2, size, size);
        sCtx.restore();
    }

    function drawThemeFrameBackgroundDetails(sCtx, w, h) {
        const borderThickness = parseInt(borderThicknessInput.value) || 26;
        sCtx.save();
        
        if (activeStickerTheme === 'doraemon') {
            sCtx.fillStyle = 'rgba(255, 255, 255, 0.42)'; // soft clouds
            drawCloud(sCtx, borderThickness / 2, h * 0.12, 24);
            drawCloud(sCtx, w - borderThickness / 2, h * 0.38, 20);
            drawCloud(sCtx, borderThickness / 2, h * 0.62, 22);
            drawCloud(sCtx, w - borderThickness / 2, h * 0.82, 26);
        } else if (activeStickerTheme === 'masha') {
            drawDaisy(sCtx, borderThickness / 2, h * 0.12, 8);
            drawDaisy(sCtx, w - borderThickness / 2, h * 0.38, 6);
            drawDaisy(sCtx, borderThickness / 2, h * 0.62, 9);
            drawDaisy(sCtx, w - borderThickness / 2, h * 0.82, 7);
        } else if (activeStickerTheme === 'cosmic') {
            sCtx.fillStyle = '#ffffff';
            drawStarDot(sCtx, borderThickness / 2, h * 0.12, 2);
            drawStarDot(sCtx, w - borderThickness / 2, h * 0.38, 1.5);
            drawStarDot(sCtx, borderThickness / 2, h * 0.62, 3);
            drawStarDot(sCtx, w - borderThickness / 2, h * 0.82, 2);
            
            // Subtly draw a planetary ring
            sCtx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
            sCtx.lineWidth = 1.5;
            sCtx.beginPath();
            sCtx.arc(w - borderThickness / 2, h * 0.22, 28, 0, Math.PI * 2);
            sCtx.stroke();
        } else if (activeStickerTheme === 'sanrio') {
            sCtx.fillStyle = 'rgba(236, 72, 153, 0.45)'; // soft pink sparkles
            drawDaisy(sCtx, borderThickness / 2, h * 0.12, 6);
            drawDaisy(sCtx, w - borderThickness / 2, h * 0.38, 5);
            drawDaisy(sCtx, borderThickness / 2, h * 0.62, 7);
            drawDaisy(sCtx, w - borderThickness / 2, h * 0.82, 6);
        } else if (activeStickerTheme === 'arcade') {
            sCtx.fillStyle = 'rgba(255, 255, 255, 0.08)';
            for (let y = h * 0.05; y < h * 0.95; y += h * 0.05) {
                sCtx.fillRect(5, y, 3, 3);
                sCtx.fillRect(w - 8, y + 20, 3, 3);
            }
        }
        
        sCtx.restore();
    }

    function drawCloud(sCtx, cx, cy, r) {
        sCtx.beginPath();
        sCtx.arc(cx, cy, r, 0, Math.PI * 2);
        sCtx.arc(cx + r * 0.5, cy - r * 0.2, r * 0.7, 0, Math.PI * 2);
        sCtx.arc(cx - r * 0.5, cy - r * 0.1, r * 0.6, 0, Math.PI * 2);
        sCtx.fill();
    }

    function drawDaisy(sCtx, cx, cy, size) {
        sCtx.save();
        sCtx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        for (let i = 0; i < 5; i++) {
            sCtx.beginPath();
            sCtx.arc(cx + Math.cos(i * Math.PI * 2 / 5) * size, cy + Math.sin(i * Math.PI * 2 / 5) * size, size * 0.7, 0, Math.PI * 2);
            sCtx.fill();
        }
        sCtx.fillStyle = '#fef08a'; // yellow pistil
        sCtx.beginPath();
        sCtx.arc(cx, cy, size * 0.5, 0, Math.PI * 2);
        sCtx.fill();
        sCtx.restore();
    }

    function drawStarDot(sCtx, cx, cy, r) {
        sCtx.beginPath();
        sCtx.arc(cx, cy, r, 0, Math.PI * 2);
        sCtx.fill();
    }

    const themeAssetPaths = {
        doraemon: 'assets/doraemon.png',
        masha: 'assets/masha.png',
        arcade: 'assets/arcade.png',
        cosmic: 'assets/cosmic.png',
        girlypop: 'assets/girlypop.png',
        sanrio: 'assets/sanrio.png'
    };

    function createTransparentStickers(imgUrl) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => {
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = img.width;
                tempCanvas.height = img.height;
                const tempCtx = tempCanvas.getContext('2d');
                tempCtx.drawImage(img, 0, 0);
                
                try {
                    const imgData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
                    const data = imgData.data;
                    const width = tempCanvas.width;
                    const height = tempCanvas.height;
                    const totalPixels = width * height;
                    const visited = new Uint8Array(totalPixels);
                    const queue = new Int32Array(totalPixels);
                    let head = 0;
                    let tail = 0;

                    const isBgWhite = (idx) => {
                        const o = idx * 4;
                        return data[o] > 235 && data[o + 1] > 235 && data[o + 2] > 235;
                    };

                    const enqueue = (x, y) => {
                        const idx = y * width + x;
                        if (visited[idx]) return;
                        visited[idx] = 1;
                        if (isBgWhite(idx)) {
                            queue[tail++] = idx;
                        }
                    };

                    // Seed BFS flood-fill from all four outer borders so white pixels
                    // INSIDE sticker outlines (eyes, faces, clothes) remain opaque.
                    for (let x = 0; x < width; x++) {
                        enqueue(x, 0);
                        enqueue(x, height - 1);
                    }
                    for (let y = 1; y < height - 1; y++) {
                        enqueue(0, y);
                        enqueue(width - 1, y);
                    }

                    while (head < tail) {
                        const idx = queue[head++];
                        data[idx * 4 + 3] = 0;
                        const x = idx % width;
                        const y = (idx - x) / width;

                        if (x > 0) enqueue(x - 1, y);
                        if (x < width - 1) enqueue(x + 1, y);
                        if (y > 0) enqueue(x, y - 1);
                        if (y < height - 1) enqueue(x, y + 1);
                    }
                    tempCtx.putImageData(imgData, 0, 0);
                    
                    const transImg = new Image();
                    transImg.onload = () => resolve(transImg);
                    transImg.onerror = reject;
                    transImg.src = tempCanvas.toDataURL();
                } catch (e) {
                    console.warn("Chroma keying failed, using fallback img", e);
                    resolve(img);
                }
            };
            img.onerror = reject;
            img.src = imgUrl;
        });
    }

    async function getThemeImage(theme) {
        if (!themeAssetPaths[theme]) return null;
        if (themeImages[theme]) return themeImages[theme];
        if (themeLoadingPromises[theme]) return themeLoadingPromises[theme];

        const promise = createTransparentStickers(themeAssetPaths[theme])
            .then((transImg) => {
                themeImages[theme] = transImg;
                return transImg;
            })
            .catch((e) => {
                console.error("Gagal memuat gambar tema " + theme + ":", e);
                return null;
            })
            .finally(() => {
                delete themeLoadingPromises[theme];
            });

        themeLoadingPromises[theme] = promise;
        return promise;
    }

    async function ensureActiveThemeLoaded() {
        if (activeStickerTheme === 'none' || !themeAssetPaths[activeStickerTheme]) return;
        if (themeImages[activeStickerTheme]) return;
        await getThemeImage(activeStickerTheme);
        refreshEditorPreview();
    }

    function getActiveFrameBgHex() {
        if (activeFramePreset === 'custom' && customColor) {
            return customColor;
        }
        switch (activeFramePreset) {
            case 'black': return '#121212';
            case 'pink': return '#ffd3e8';
            case 'green': return '#dcfce7';
            case 'blue': return '#d3e5ff';
            case 'yellow': return '#fef08a';
            case 'purple': return '#f3e8ff';
            case 'maroon': return '#991b1b';
            case 'burgundy': return '#800020';
            case 'white':
            default:
                return '#ffffff';
        }
    }

    function isDarkColor(hex) {
        if (typeof hex !== 'string') return false;
        const clean = hex.replace('#', '');
        if (clean.length !== 6) return false;
        const r = parseInt(clean.slice(0, 2), 16);
        const g = parseInt(clean.slice(2, 4), 16);
        const b = parseInt(clean.slice(4, 6), 16);
        const brightness = (r * 299 + g * 587 + b * 114) / 1000;
        return brightness < 145;
    }

    function isDarkFrameBackground(includeLayout = true) {
        if (includeLayout && activeLayout === 'filmstrip') return true;
        if (activePattern === 'stars') return true;
        if (activePattern === 'rainbow' || activePattern === 'sunset') return false;
        return isDarkColor(getActiveFrameBgHex());
    }

    function drawFrameBackground(sCtx, w, h) {
        sCtx.fillStyle = getActiveFrameBgHex();
        sCtx.fillRect(0, 0, w, h);

        // Draw Pattern Overlay
        if (activePattern === 'rainbow') {
            const grad = sCtx.createLinearGradient(0, 0, w, h);
            grad.addColorStop(0, '#ffadad');
            grad.addColorStop(0.2, '#ffd3b6');
            grad.addColorStop(0.4, '#ffeaa7');
            grad.addColorStop(0.6, '#caffbf');
            grad.addColorStop(0.8, '#9bf6ff');
            grad.addColorStop(1, '#ffc6ff');
            sCtx.fillStyle = grad;
            sCtx.fillRect(0, 0, w, h);
        } else if (activePattern === 'dots') {
            sCtx.fillStyle = 'rgba(255, 255, 255, 0.45)';
            const dotRadius = Math.max(3, w * 0.008); // scale dots with size
            const spacing = Math.max(20, w * 0.05);
            for (let x = spacing/2; x < w; x += spacing) {
                for (let y = spacing/2; y < h; y += spacing) {
                    sCtx.beginPath();
                    sCtx.arc(x, y, dotRadius, 0, Math.PI * 2);
                    sCtx.fill();
                }
            }
        } else if (activePattern === 'stripes') {
            sCtx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            const stripeWidth = Math.max(10, w * 0.025);
            sCtx.save();
            sCtx.beginPath();
            sCtx.rect(0, 0, w, h);
            sCtx.clip();
            for (let i = -h; i < w; i += stripeWidth * 2.5) {
                sCtx.beginPath();
                sCtx.moveTo(i, 0);
                sCtx.lineTo(i + stripeWidth, 0);
                sCtx.lineTo(i + stripeWidth + h, h);
                sCtx.lineTo(i + h, h);
                sCtx.closePath();
                sCtx.fill();
            }
            sCtx.restore();
        } else if (activePattern === 'sunset') {
            const grad = sCtx.createLinearGradient(0, 0, 0, h);
            grad.addColorStop(0, '#ff9a9e');
            grad.addColorStop(0.5, '#fecfef');
            grad.addColorStop(1, '#a1c4fd');
            sCtx.fillStyle = grad;
            sCtx.fillRect(0, 0, w, h);
        } else if (activePattern === 'stars') {
            // Night sky backdrop so yellow/white stars are always visible (matches swatch preview)
            sCtx.fillStyle = '#0f172a';
            sCtx.fillRect(0, 0, w, h);
            sCtx.fillStyle = 'rgba(254, 240, 138, 0.85)';
            // Draw deterministic starry pattern
            for (let i = 0; i < 60; i++) {
                const x = (i * 137 + 59) % w;
                const y = (i * 283 + 97) % h;
                const r = ((i * 17) % 3) + 2;
                sCtx.beginPath();
                sCtx.arc(x, y, r, 0, Math.PI * 2);
                sCtx.fill();
            }
        }
    }

    function drawStamp(sCtx, w, y, text, hasDate) {
        const darkBg = isDarkFrameBackground(true);
        const textColor = darkBg ? '#f8fafc' : '#0f172a';
        
        sCtx.fillStyle = textColor;
        sCtx.textAlign = 'center';
        
        sCtx.font = 'bold 24px "Playfair Display", Georgia, serif';
        sCtx.letterSpacing = '2px';
        sCtx.fillText(text, w / 2, y);
        
        if (hasDate) {
            const today = new Date();
            const dateStr = `${(today.getMonth() + 1).toString().padStart(2, '0')}/${today.getDate().toString().padStart(2, '0')}/${today.getFullYear()}`;
            sCtx.font = '500 13px "Plus Jakarta Sans", sans-serif';
            sCtx.fillStyle = darkBg ? '#cbd5e1' : '#475569';
            sCtx.fillText(dateStr, w / 2, y + 25);
        }
    }

    // --- Interactive Sticker Lab (Drag / Scale / Drop) ---
    function clearEditorStickers() {
        placedStickers = [];
        const existing = previewContainer.querySelectorAll('.sticker-item');
        existing.forEach(s => s.remove());
    }

    stickerSelectBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const emoji = btn.getAttribute('data-sticker');
            addSticker(emoji);
        });
    });

    function addSticker(emoji) {
        const stickerItem = document.createElement('div');
        stickerItem.className = 'sticker-item';
        stickerItem.textContent = emoji;
        stickerItem.style.left = '50%';
        stickerItem.style.top = '50%';
        stickerItem.style.fontSize = '40px';
        
        previewContainer.appendChild(stickerItem);
        
        const stickerObj = {
            element: stickerItem,
            emoji: emoji,
            x: 0.5,
            y: 0.5,
            size: 40
        };
        
        placedStickers.push(stickerObj);
        makeStickerDraggable(stickerItem, stickerObj);
    }

    function makeStickerDraggable(stickerItem, stickerObj) {
        let isDragging = false;
        let startX, startY;
        let initialLeft, initialTop;
        
        stickerItem.addEventListener('mousedown', startDrag);
        stickerItem.addEventListener('touchstart', startDrag, { passive: false });
        
        function startDrag(e) {
            document.querySelectorAll('.sticker-item').forEach(s => s.classList.remove('selected'));
            stickerItem.classList.add('selected');
            
            isDragging = true;
            const clientX = e.type.startsWith('touch') ? e.touches[0].clientX : e.clientX;
            const clientY = e.type.startsWith('touch') ? e.touches[0].clientY : e.clientY;
            
            startX = clientX;
            startY = clientY;
            
            const rect = stickerItem.getBoundingClientRect();
            const parentRect = previewContainer.getBoundingClientRect();
            initialLeft = rect.left - parentRect.left + rect.width / 2;
            initialTop = rect.top - parentRect.top + rect.height / 2;
            
            document.addEventListener('mousemove', dragMove);
            document.addEventListener('mouseup', dragEnd);
            document.addEventListener('touchmove', dragMove, { passive: false });
            document.addEventListener('touchend', dragEnd);
            
            e.preventDefault();
        }
        
        function dragMove(e) {
            if (!isDragging) return;
            const clientX = e.type.startsWith('touch') ? e.touches[0].clientX : e.clientX;
            const clientY = e.type.startsWith('touch') ? e.touches[0].clientY : e.clientY;
            
            const dx = clientX - startX;
            const dy = clientY - startY;
            
            const newLeft = initialLeft + dx;
            const newTop = initialTop + dy;
            
            const parentRect = previewContainer.getBoundingClientRect();
            
            const pctX = Math.max(0, Math.min(1, newLeft / parentRect.width));
            const pctY = Math.max(0, Math.min(1, newTop / parentRect.height));
            
            stickerItem.style.left = `${pctX * 100}%`;
            stickerItem.style.top = `${pctY * 100}%`;
            
            stickerObj.x = pctX;
            stickerObj.y = pctY;
            
            e.preventDefault();
        }
        
        function dragEnd() {
            isDragging = false;
            document.removeEventListener('mousemove', dragMove);
            document.removeEventListener('mouseup', dragEnd);
            document.removeEventListener('touchmove', dragMove);
            document.removeEventListener('touchend', dragEnd);
        }
        
        stickerItem.addEventListener('dblclick', () => {
            stickerItem.remove();
            placedStickers = placedStickers.filter(s => s !== stickerObj);
        });
        
        stickerItem.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -4 : 4;
            stickerObj.size = Math.max(20, Math.min(120, stickerObj.size + delta));
            stickerItem.style.fontSize = `${stickerObj.size}px`;
        });
    }

    // Combine sticker elements onto download file
    function generateFinalCollageWithStickers(baseCollageUrl) {
        return new Promise((resolve) => {
            if (placedStickers.length === 0) {
                resolve(baseCollageUrl);
                return;
            }
            
            const img = new Image();
            img.onload = () => {
                const finalCanvas = document.createElement('canvas');
                finalCanvas.width = img.width;
                finalCanvas.height = img.height;
                const finalCtx = finalCanvas.getContext('2d');
                
                finalCtx.drawImage(img, 0, 0);
                
                placedStickers.forEach(sticker => {
                    finalCtx.save();
                    
                    const cx = sticker.x * finalCanvas.width;
                    const cy = sticker.y * finalCanvas.height;
                    
                    finalCtx.translate(cx, cy);
                    finalCtx.textAlign = 'center';
                    finalCtx.textBaseline = 'middle';
                    
                    const previewRect = previewContainer.getBoundingClientRect();
                    const scaleFactor = finalCanvas.width / previewRect.width;
                    const finalFontSize = sticker.size * scaleFactor;
                    
                    finalCtx.font = `${finalFontSize}px Arial`;
                    finalCtx.fillText(sticker.emoji, 0, 0);
                    finalCtx.restore();
                });
                
                resolve(finalCanvas.toDataURL('image/jpeg', 0.88));
            };
            img.src = baseCollageUrl;
        });
    }

    // --- Helper to match downloaded file extension with actual MIME type ---
    function getExtensionFromDataUrl(dataUrl) {
        if (typeof dataUrl !== 'string') return 'jpg';
        if (dataUrl.startsWith('data:image/png')) return 'png';
        if (dataUrl.startsWith('data:image/gif')) return 'gif';
        if (dataUrl.startsWith('data:image/webp')) return 'webp';
        return 'jpg';
    }

    function getDownloadBaseName() {
        const cfg = getLayoutConfig(activeLayout);
        if (cfg.fileSlug) return `aura_booth_${cfg.fileSlug}`;
        return stampTextInput.value.trim().replace(/\s+/g, '_').toLowerCase() || 'aura_booth';
    }

    // --- Action Button triggers ---
    downloadBtn.addEventListener('click', async () => {
        await ensureActiveTemplateLoaded();
        await ensureActiveThemeLoaded();
        const finalCollageUrl = await generateFinalCollageWithStickers(compiledPreviewImg.src);
        const ext = getExtensionFromDataUrl(finalCollageUrl);
        
        const link = document.createElement('a');
        link.download = `${getDownloadBaseName()}_${Date.now()}.${ext}`;
        link.href = finalCollageUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Save to Local Gallery
        if (currentSessionGalleryId) {
            saveToGallery(finalCollageUrl, currentSessionGalleryId);
        }
    });

    function dataUrlToFile(dataUrl, filename) {
        const parts = dataUrl.split(',');
        const mimeMatch = parts[0].match(/:(.*?);/);
        const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
        const binary = atob(parts[1]);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return new File([bytes], filename, { type: mime });
    }

    // Show Web Share button only on browsers that support sharing image files
    if (shareBtn && typeof navigator.share === 'function' && typeof navigator.canShare === 'function') {
        try {
            const testFile = new File([new Uint8Array(0)], 'test.jpg', { type: 'image/jpeg' });
            if (navigator.canShare({ files: [testFile] })) {
                shareBtn.classList.remove('hidden');
            }
        } catch (e) {
            // Leave share button hidden if unsupported
        }

        shareBtn.addEventListener('click', async () => {
            if (!compiledPreviewImg.src) return;
            try {
                await ensureActiveTemplateLoaded();
                await ensureActiveThemeLoaded();
                const finalCollageUrl = await generateFinalCollageWithStickers(compiledPreviewImg.src);
                const ext = getExtensionFromDataUrl(finalCollageUrl);
                const file = dataUrlToFile(finalCollageUrl, `${getDownloadBaseName()}_${Date.now()}.${ext}`);
                await navigator.share({
                    title: 'AURA BOOTH',
                    text: 'Lihat hasil foto stripku dari AURA BOOTH!',
                    files: [file]
                });
            } catch (err) {
                if (err && err.name !== 'AbortError') {
                    console.warn('Web Share gagal:', err);
                }
            }
        });
    }

    retakeBtn.addEventListener('click', () => {
        // Go back to step 1
        navigateToStep(1);
    });

    // Simulated QR Code Generator Modal removed

    // Real Animated GIF compiler using gifshot — renders inside the ACTIVE SELECTED TEMPLATE!
    downloadGifBtn.addEventListener('click', async () => {
        if (capturedFrames.length < 2) {
            alert('Pembuatan GIF membutuhkan minimal 2 pose foto.');
            return;
        }
        if (typeof gifshot === 'undefined') {
            alert('Library pembuat GIF gagal dimuat. Periksa koneksi internet Anda lalu muat ulang halaman.');
            return;
        }
        if (isCompilingGif) return;
        
        isCompilingGif = true;
        downloadGifBtn.disabled = true;
        downloadGifBtn.innerHTML = '<i data-lucide="loader" class="spin-loader"></i> Membuat GIF...';
        safeCreateIcons();

        await ensureActiveTemplateLoaded();
        await ensureActiveThemeLoaded();

        // 1. Compute exact aspect-preserved GIF dimensions matching the active template/layout
        const borderThickness = parseInt(borderThicknessInput.value) || 26;
        const radius = parseInt(cornerRadiusInput.value);
        const geom = buildLayoutGeometry(activeLayout, borderThickness, Number.isNaN(radius) ? 8 : radius);
        const fitScale = Math.min(1, 460 / geom.width, 680 / geom.height);
        const gifW = Math.max(120, Math.round((geom.width * fitScale) / 2) * 2);
        const gifH = Math.max(120, Math.round((geom.height * fitScale) / 2) * 2);

        // 2. Render each animation frame with the chosen template while cycling poses across slots
        const poseTotal = capturedFrames.length;
        const slotCount = geom.slots.length;
        const baseFrames = [];
        for (let shift = 0; shift < poseTotal; shift++) {
            const shiftedFrames = [];
            for (let s = 0; s < slotCount; s++) {
                shiftedFrames.push(capturedFrames[(s + shift) % poseTotal]);
            }
            const frameCanvas = renderCollageToCanvas(shiftedFrames, {
                targetWidth: gifW,
                targetHeight: gifH,
                skipGrain: true,
                drawPlacedStickers: true
            });
            baseFrames.push(frameCanvas.toDataURL('image/jpeg', 0.9));
        }

        // 3. Create smooth Boomerang loop sequence: 0, 1, 2, ..., N-1, N-2, ..., 1
        const gifFrames = [];
        if (baseFrames.length > 2) {
            for (let i = 0; i < baseFrames.length; i++) {
                gifFrames.push(baseFrames[i]);
            }
            for (let i = baseFrames.length - 2; i > 0; i--) {
                gifFrames.push(baseFrames[i]);
            }
        } else {
            gifFrames.push(...baseFrames);
        }

        // 4. Compile animated GIF with exact template dimensions
        try {
            gifshot.createGIF({
                images: gifFrames,
                gifWidth: gifW,
                gifHeight: gifH,
                interval: 0.34,
                numFrames: gifFrames.length,
                frameDuration: 3.4
            }, function(obj) {
                isCompilingGif = false;
                downloadGifBtn.innerHTML = '<i data-lucide="clapperboard"></i> Download GIF';
                safeCreateIcons();
                updateGifButtonState();
                
                if (!obj.error) {
                    const link = document.createElement('a');
                    link.download = `${getDownloadBaseName()}_gif_${Date.now()}.gif`;
                    link.href = obj.image;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                } else {
                    alert('Gagal membuat GIF: ' + obj.error);
                }
            });
        } catch (err) {
            isCompilingGif = false;
            downloadGifBtn.innerHTML = '<i data-lucide="clapperboard"></i> Download GIF';
            safeCreateIcons();
            updateGifButtonState();
            alert('Gagal membuat GIF: ' + (err && err.message ? err.message : 'Terjadi kesalahan'));
        }
    });

    // --- Saved Gallery Management ---
    function saveToGallery(imgDataUrl, id) {
        if (!document.getElementById('gallery-grid')) return;
        let gallery = [];
        try {
            const saved = localStorage.getItem('aura_booth_gallery');
            if (saved) {
                gallery = JSON.parse(saved);
            }
        } catch (e) {
            console.warn('Gallery loading failed, resetting:', e);
        }
        
        const existingIdx = gallery.findIndex(item => item.id === id);
        if (existingIdx !== -1) {
            gallery[existingIdx].data = imgDataUrl;
        } else {
            gallery.unshift({ id, data: imgDataUrl });
        }
        
        // limit history storage size
        if (gallery.length > 12) {
            gallery = gallery.slice(0, 12);
        }
        
        try {
            localStorage.setItem('aura_booth_gallery', JSON.stringify(gallery));
        } catch (e) {
            console.error('Storage full, clearing oldest items:', e);
            if (gallery.length > 3) {
                gallery = gallery.slice(0, 6);
                try {
                    localStorage.setItem('aura_booth_gallery', JSON.stringify(gallery));
                } catch (retryErr) {
                    console.warn('Unable to save gallery after trim:', retryErr);
                }
            }
        }
        
        renderGallery();
    }

    function deleteFromGallery(id) {
        let gallery = [];
        const saved = localStorage.getItem('aura_booth_gallery');
        if (saved) {
            gallery = JSON.parse(saved);
        }
        gallery = gallery.filter(item => item.id !== id);
        localStorage.setItem('aura_booth_gallery', JSON.stringify(gallery));
        renderGallery();
    }

    function renderGallery() {
        const galleryGrid = document.getElementById('gallery-grid');
        if (!galleryGrid) return;
        
        galleryGrid.innerHTML = '';
        let gallery = [];
        
        try {
            const saved = localStorage.getItem('aura_booth_gallery');
            if (saved) {
                gallery = JSON.parse(saved);
            }
        } catch (e) {
            console.warn('Load gallery error:', e);
        }
        
        if (gallery.length === 0) {
            galleryGrid.innerHTML = `
                <div class="gallery-empty">
                    <i data-lucide="image-off"></i>
                    <p>Belum ada foto yang diambil. Mulai foto sekarang!</p>
                </div>
            `;
            safeCreateIcons();
            return;
        }
        
        gallery.forEach(item => {
            const card = document.createElement('div');
            card.className = 'gallery-item';
            
            const img = document.createElement('img');
            img.src = item.data;
            img.alt = 'Saved Collage';
            card.appendChild(img);
            
            const overlay = document.createElement('div');
            overlay.className = 'gallery-item-overlay';
            
            const viewBtn = document.createElement('button');
            viewBtn.className = 'gallery-item-btn';
            viewBtn.title = 'Lihat';
            viewBtn.innerHTML = '<i data-lucide="eye"></i>';
            viewBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                viewModalImg.src = item.data;
                viewModal.classList.remove('hidden');
            });
            
            const delBtn = document.createElement('button');
            delBtn.className = 'gallery-item-btn btn-delete';
            delBtn.title = 'Hapus';
            delBtn.innerHTML = '<i data-lucide="trash-2"></i>';
            delBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm('Hapus foto ini dari galeri Anda?')) {
                    deleteFromGallery(item.id);
                }
            });
            
            overlay.appendChild(viewBtn);
            overlay.appendChild(delBtn);
            card.appendChild(overlay);
            
            galleryGrid.appendChild(card);
        });
        
        safeCreateIcons();
    }

    // Modal view details
    closeViewBtn.addEventListener('click', () => {
        viewModal.classList.add('hidden');
    });
    
    viewDownloadBtn.addEventListener('click', () => {
        const ext = getExtensionFromDataUrl(viewModalImg.src);
        const link = document.createElement('a');
        link.download = `aura_booth_saved_${Date.now()}.${ext}`;
        link.href = viewModalImg.src;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });

    viewModal.addEventListener('click', (e) => {
        if (e.target === viewModal) {
            viewModal.classList.add('hidden');
        }
    });

    // Global Escape key handler for modals and active countdown cancel
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!viewModal.classList.contains('hidden')) {
                viewModal.classList.add('hidden');
            } else if (isCapturing) {
                cancelCapture();
            }
        }
    });

    // --- Startups Setup ---
    syncSelectedLayoutCard(activeLayout);
    updateStepperUI();
    renderGallery();
    // Sticker theme sprites & template overlays are lazy-loaded when selected
    // to keep initial page load fast and responsive.
});
