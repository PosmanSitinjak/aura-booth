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
    const poseFilterBtns = document.querySelectorAll('.pose-filter-btn');
    const catalogEmptyState = document.getElementById('catalog-empty-state');
    const resetCatalogFiltersBtn = document.getElementById('reset-catalog-filters-btn');
    const layoutCards = document.querySelectorAll('.layout-card');
    const stepperItems = document.querySelectorAll('.stepper-item');
    const stepperStep3 = document.getElementById('stepper-step-3');
    const studioToast = document.getElementById('studio-toast');
    const studioToastText = document.getElementById('studio-toast-text');
    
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
    const gifPreviewImg = document.getElementById('gif-preview-img');
    const gifLiveBadge = document.getElementById('gif-live-badge');
    const stageModeBtns = document.querySelectorAll('.stage-mode-btn');
    const stageGifTab = document.getElementById('stage-gif-tab');
    const applyGrainCheckbox = document.getElementById('apply-grain');

    const editorActiveTag = document.getElementById('editor-active-tag');
    const editorFilterPills = document.querySelectorAll('.editor-pill');

    const stickerSelectBtns = document.querySelectorAll('.sticker-select-btn');

    const downloadBtn = document.getElementById('download-btn');
    const shareBtn = document.getElementById('share-btn');
    const downloadGifBtn = document.getElementById('download-gif-btn');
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
    let activeLayout = initialActiveCard ? initialActiveCard.getAttribute('data-layout') : 'tpl_night_movie_single';
    let isCapturing = false;
    let isCompilingGif = false;
    let captureSessionId = 0;
    let renderLoopId = null;
    let cameraRequestId = 0;
    let liveTemplateFrameTick = 0;
    let liveTargetSlotIndex = 0;
    let editorPreviewMode = 'photo';
    let gifPreviewFrames = [];
    let gifPreviewFrameIdx = 0;
    let gifPreviewTimerId = null;
    let activeCategoryFilter = 'all';
    let activePoseFilter = 'all';
    let toastTimerId = null;
    let downloadBtnFeedbackTimerId = null;

    let audioCtx = null;
    let soundEnabled = true;
    let mirrorEnabled = true;
    let capturedFrames = [];
    let sessionCapturedAt = null;
    let currentSessionGalleryId = null;

    let placedStickers = [];
    let selectedDeviceId = '';
    const templateImages = {};
    const templateLoadingPromises = {};

    // --- Real-Time Date & Time Formatting for All Templates ---
    const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    function formatSessionTokens(date) {
        const d = date instanceof Date ? date : new Date();
        const weekdayLong = WEEKDAYS_LONG[d.getDay()];
        const monthShort = MONTHS_SHORT[d.getMonth()];
        const monthUpper = monthShort.toUpperCase();
        const day = d.getDate();
        const dd = String(day).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = String(d.getFullYear());
        const yy = yyyy.slice(-2);
        const h24 = d.getHours();
        const hh24 = String(h24).padStart(2, '0');
        const min = String(d.getMinutes()).padStart(2, '0');
        const h12 = h24 % 12 || 12;
        const ampm = h24 >= 12 ? 'PM' : 'AM';
        const time24 = `${hh24}:${min}`;
        const time12 = `${h12}:${min} ${ampm}`;
        return {
            weekdayLong,
            monthShort,
            monthUpper,
            day,
            dd,
            mm,
            yyyy,
            yy,
            time24,
            time12,
            ticketDate: `${weekdayLong}, ${monthShort} ${day}`,
            dateUpper: `${dd} ${monthUpper} ${yyyy}`,
            dateTitle: `${dd} ${monthShort} ${yyyy}`,
            dateSlash: `${dd}/${mm}/${yyyy}`,
            dateDot: `${dd}.${mm}.${yyyy}`,
            y2kStamp: `${yy}/${mm}/${dd}  ${time24}`,
            filmStamp: `'${yy} ${mm} ${dd}  •  ${time24}`
        };
    }

    function drawTemplateDateStamps(sCtx, cfg, scale, timestamp) {
        if (!cfg || !Array.isArray(cfg.dateStamps) || cfg.dateStamps.length === 0) return;
        const tokens = formatSessionTokens(timestamp);
        cfg.dateStamps.forEach(st => {
            const label = typeof st.text === 'function' ? st.text(tokens) : String(st.text || '');
            if (!label) return;
            sCtx.save();
            sCtx.fillStyle = st.color || '#141413';
            sCtx.textAlign = st.align || 'center';
            sCtx.textBaseline = st.baseline || 'middle';
            const weight = st.weight || '600';
            const fontSize = (st.size || 12) * scale;
            const family = st.family || '"JetBrains Mono", monospace';
            sCtx.font = `${weight} ${fontSize}px ${family}`;
            const drawX = st.x * scale;
            const drawY = st.y * scale;
            if (st.maxWidth) {
                sCtx.fillText(label, drawX, drawY, st.maxWidth * scale);
            } else {
                sCtx.fillText(label, drawX, drawY);
            }
            sCtx.restore();
        });
    }

    // --- Shared Helpers ---
    function safeCreateIcons() {
        if (typeof lucide !== 'undefined' && typeof lucide.createIcons === 'function') {
            lucide.createIcons();
        }
    }

    function showStudioToast(message) {
        if (!studioToast || !studioToastText) return;
        studioToastText.textContent = message;
        studioToast.classList.remove('hidden');
        if (toastTimerId !== null) clearTimeout(toastTimerId);
        toastTimerId = setTimeout(() => {
            studioToast.classList.add('hidden');
            toastTimerId = null;
        }, 2500);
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

    // Declarative registry of all 24 full-art Aura Booth photo templates (alpha-cutout PNG overlays + real-time timestamps)
    const LAYOUT_CONFIGS = {
        tpl_night_movie_single: {
            label: 'Night Movie Strip — Bioskop (3 Foto)',
            count: 3,
            fileSlug: 'night_movie_strip',
            overlaySrc: 'assets/templates/tpl_night_movie_single.png',
            width: 341,
            height: 1024,
            outputScale: 2.5,
            slots: [
                { x: 31, y: 209, w: 277, h: 199 },
                { x: 31, y: 421, w: 277, h: 213 },
                { x: 31, y: 646, w: 277, h: 214 }
            ],
            dateStamps: [
                { x: 82, y: 120, align: 'center', size: 10.5, weight: '700', family: '"Plus Jakarta Sans", sans-serif', color: '#1e293b', maxWidth: 88, text: t => t.ticketDate },
                { x: 82, y: 149, align: 'center', size: 13.5, weight: '700', family: '"Plus Jakarta Sans", sans-serif', color: '#1e293b', maxWidth: 86, text: t => t.time12 }
            ]
        },
        tpl_spotify_player: {
            label: 'Now Playing — Music Card (1 Foto)',
            count: 1,
            fileSlug: 'now_playing',
            overlaySrc: 'assets/templates/tpl_spotify_player.png',
            width: 682,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 66, y: 118, w: 550, h: 550 }
            ],
            dateStamps: [
                { x: 66, y: 763, align: 'left', size: 19, weight: '500', family: '"Plus Jakarta Sans", sans-serif', color: '#a5aab9', maxWidth: 460, text: t => `Aura Booth Studio • ${t.dateTitle}, ${t.time24}` }
            ]
        },
        tpl_daily_times: {
            label: 'The Aura Times — Koran (4 Foto)',
            count: 4,
            fileSlug: 'daily_times',
            overlaySrc: 'assets/templates/tpl_daily_times.png',
            width: 682,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 48, y: 304, w: 284, h: 224 },
                { x: 350, y: 304, w: 284, h: 224 },
                { x: 48, y: 546, w: 284, h: 224 },
                { x: 350, y: 546, w: 284, h: 224 }
            ],
            dateStamps: [
                { x: 638, y: 173, align: 'right', size: 11.5, weight: '700', family: '"JetBrains Mono", monospace', color: '#5f5950', maxWidth: 195, text: t => `${t.dateUpper} • ${t.time24}` }
            ]
        },
        tpl_boarding_pass: {
            label: 'Boarding Pass — VIP (2 Foto)',
            count: 2,
            fileSlug: 'boarding_pass',
            overlaySrc: 'assets/templates/tpl_boarding_pass.png',
            width: 682,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 52, y: 290, w: 578, h: 268 },
                { x: 52, y: 578, w: 578, h: 268 }
            ],
            dateStamps: [
                { x: 54, y: 198, align: 'left', size: 12, weight: '700', family: '"JetBrains Mono", monospace', color: '#646e7e', maxWidth: 280, text: t => `DEPARTURE: ${t.dateUpper}` },
                { x: 628, y: 257, align: 'right', size: 16.5, weight: '700', family: '"Plus Jakarta Sans", sans-serif', color: '#142a4e', maxWidth: 140, text: t => t.time24 }
            ]
        },
        tpl_polaroid_stack: {
            label: 'Instant Polaroid — 2×2 (4 Foto)',
            count: 4,
            fileSlug: 'instant_polaroid',
            overlaySrc: 'assets/templates/tpl_polaroid_stack.png',
            width: 682,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 60, y: 148, w: 258, h: 278 },
                { x: 364, y: 148, w: 258, h: 278 },
                { x: 60, y: 516, w: 258, h: 278 },
                { x: 364, y: 516, w: 258, h: 278 }
            ],
            dateStamps: [
                { x: 341, y: 963, align: 'center', size: 12, weight: '600', family: '"JetBrains Mono", monospace', color: '#7c7266', maxWidth: 540, text: t => `CAPTURED  •  ${t.dateUpper}  •  ${t.time24}` }
            ]
        },
        tpl_kodak_gold: {
            label: 'Aura Gold 400 — Film 35mm (4 Foto)',
            count: 4,
            fileSlug: 'aura_gold_400',
            overlaySrc: 'assets/templates/tpl_kodak_gold.png',
            width: 368,
            height: 1024,
            outputScale: 2.5,
            slots: [
                { x: 56, y: 74, w: 256, h: 192 },
                { x: 56, y: 290, w: 256, h: 192 },
                { x: 56, y: 506, w: 256, h: 192 },
                { x: 56, y: 722, w: 256, h: 192 }
            ],
            dateStamps: [
                { x: 184, y: 991, align: 'center', size: 11, weight: '700', family: '"JetBrains Mono", monospace', color: '#f5a623', maxWidth: 260, text: t => t.filmStamp }
            ]
        },
        tpl_pastel_dream: {
            label: 'Dreamy Days — Pastel (4 Foto)',
            count: 4,
            fileSlug: 'dreamy_days',
            overlaySrc: 'assets/templates/tpl_pastel_dream.png',
            width: 368,
            height: 1024,
            outputScale: 2.5,
            slots: [
                { x: 40, y: 110, w: 288, h: 188 },
                { x: 40, y: 314, w: 288, h: 188 },
                { x: 40, y: 518, w: 288, h: 188 },
                { x: 40, y: 722, w: 288, h: 188 }
            ],
            dateStamps: [
                { x: 184, y: 974, align: 'center', size: 10.5, weight: '700', family: '"JetBrains Mono", monospace', color: '#806298', maxWidth: 260, text: t => `${t.dateUpper}  •  ${t.time24}` }
            ]
        },
        tpl_happy_birthday: {
            label: 'Happy Birthday — Party (3 Foto)',
            count: 3,
            fileSlug: 'happy_birthday',
            overlaySrc: 'assets/templates/tpl_happy_birthday.png',
            width: 368,
            height: 1024,
            outputScale: 2.5,
            slots: [
                { x: 40, y: 176, w: 288, h: 204 },
                { x: 40, y: 400, w: 288, h: 204 },
                { x: 40, y: 624, w: 288, h: 204 }
            ],
            dateStamps: [
                { x: 184, y: 922, align: 'center', size: 11.5, weight: '700', family: '"JetBrains Mono", monospace', color: '#1e2944', maxWidth: 280, text: t => `${t.dateUpper}  •  ${t.time24}` }
            ]
        },
        tpl_cafe_menu: {
            label: 'Aura Café — Matcha (3 Foto)',
            count: 3,
            fileSlug: 'aura_cafe',
            overlaySrc: 'assets/templates/tpl_cafe_menu.png',
            width: 368,
            height: 1024,
            outputScale: 2.5,
            slots: [
                { x: 42, y: 172, w: 284, h: 204 },
                { x: 42, y: 396, w: 284, h: 204 },
                { x: 42, y: 620, w: 284, h: 204 }
            ],
            dateStamps: [
                { x: 184, y: 930, align: 'center', size: 11, weight: '700', family: '"JetBrains Mono", monospace', color: '#d4decc', maxWidth: 280, text: t => `${t.dateUpper}  •  ${t.time24}` }
            ]
        },
        tpl_magazine: {
            label: 'Aura Magazine — Cover (1 Foto)',
            count: 1,
            fileSlug: 'aura_magazine',
            overlaySrc: 'assets/templates/tpl_magazine.png',
            width: 682,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 32, y: 32, w: 618, h: 960 }
            ],
            dateStamps: [
                { x: 341, y: 196, align: 'center', size: 13.5, weight: '700', family: '"JetBrains Mono", monospace', color: '#f5e0b4', maxWidth: 560, text: t => `SPECIAL ISSUE  •  ${t.dateUpper}  •  ${t.time24}` },
                { x: 124, y: 946, align: 'center', size: 10.5, weight: '700', family: '"JetBrains Mono", monospace', color: '#141413', maxWidth: 120, text: t => t.dateSlash }
            ]
        },
        tpl_checker_pop: {
            label: 'Checker Pop — Retro (4 Foto)',
            count: 4,
            fileSlug: 'checker_pop',
            overlaySrc: 'assets/templates/tpl_checker_pop.png',
            width: 368,
            height: 1024,
            outputScale: 2.5,
            slots: [
                { x: 42, y: 114, w: 284, h: 186 },
                { x: 42, y: 316, w: 284, h: 186 },
                { x: 42, y: 518, w: 284, h: 186 },
                { x: 42, y: 720, w: 284, h: 186 }
            ],
            dateStamps: [
                { x: 184, y: 963, align: 'center', size: 10.5, weight: '700', family: '"JetBrains Mono", monospace', color: '#ffffff', maxWidth: 255, text: t => `${t.dateUpper}  •  ${t.time24}` }
            ]
        },
        tpl_grad_edition: {
            label: 'Class of Year — Wisuda (3 Foto)',
            count: 3,
            fileSlug: 'graduation_edition',
            overlaySrc: 'assets/templates/tpl_grad_edition.png',
            width: 368,
            height: 1024,
            outputScale: 2.5,
            slots: [
                { x: 42, y: 172, w: 284, h: 204 },
                { x: 42, y: 396, w: 284, h: 204 },
                { x: 42, y: 620, w: 284, h: 204 }
            ],
            dateStamps: [
                { x: 184, y: 888, align: 'center', size: 30, weight: 'italic 700', family: '"Playfair Display", Georgia, serif', color: '#dab266', maxWidth: 290, text: t => `Class of ${t.yyyy}` },
                { x: 184, y: 928, align: 'center', size: 11, weight: '700', family: '"JetBrains Mono", monospace', color: '#f7f2e8', maxWidth: 280, text: t => `${t.dateUpper}  •  ${t.time24}` }
            ]
        },
        tpl_family_grid: {
            label: 'Together Forever — 6-Cut (6 Foto)',
            count: 6,
            fileSlug: 'together_forever',
            overlaySrc: 'assets/templates/tpl_family_grid.png',
            width: 682,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 48, y: 178, w: 282, h: 224 },
                { x: 352, y: 178, w: 282, h: 224 },
                { x: 48, y: 422, w: 282, h: 224 },
                { x: 352, y: 422, w: 282, h: 224 },
                { x: 48, y: 666, w: 282, h: 224 },
                { x: 352, y: 666, w: 282, h: 224 }
            ],
            dateStamps: [
                { x: 341, y: 976, align: 'center', size: 11.5, weight: '600', family: '"JetBrains Mono", monospace', color: '#746e66', maxWidth: 560, text: t => `6-FRAME KEEPSAKE  •  ${t.dateUpper}  •  ${t.time24}` }
            ]
        },
        tpl_breaking_news: {
            label: 'Aura Post — Tabloid (2 Foto)',
            count: 2,
            fileSlug: 'aura_post',
            overlaySrc: 'assets/templates/tpl_breaking_news.png',
            width: 682,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 48, y: 290, w: 586, h: 292 },
                { x: 48, y: 606, w: 586, h: 292 }
            ],
            dateStamps: [
                { x: 634, y: 950, align: 'right', size: 12, weight: '700', family: '"JetBrains Mono", monospace', color: '#141413', maxWidth: 260, text: t => `${t.dateUpper} • ${t.time24}` }
            ]
        },
        tpl_receipt: {
            label: 'Studio Receipt — Struk (3 Foto)',
            count: 3,
            fileSlug: 'studio_receipt',
            overlaySrc: 'assets/templates/tpl_receipt.png',
            width: 360,
            height: 1024,
            outputScale: 2.5,
            slots: [
                { x: 38, y: 178, w: 284, h: 200 },
                { x: 38, y: 394, w: 284, h: 200 },
                { x: 38, y: 610, w: 284, h: 200 }
            ],
            dateStamps: [
                { x: 180, y: 91, align: 'center', size: 10.5, weight: '600', family: '"JetBrains Mono", monospace', color: '#69696e', maxWidth: 286, text: t => `${t.dateSlash}  •  ${t.time24}  •  TERM 01` }
            ]
        },
        tpl_y2k_cam: {
            label: 'Y2K Digicam (4 Foto)',
            count: 4,
            fileSlug: 'y2k_digicam',
            overlaySrc: 'assets/templates/tpl_y2k_cam.png',
            width: 368,
            height: 1024,
            outputScale: 2.5,
            slots: [
                { x: 42, y: 124, w: 284, h: 186 },
                { x: 42, y: 326, w: 284, h: 186 },
                { x: 42, y: 528, w: 284, h: 186 },
                { x: 42, y: 730, w: 284, h: 186 }
            ],
            dateStamps: [
                { x: 310, y: 56, align: 'right', size: 12, weight: '700', family: '"JetBrains Mono", monospace', color: '#fbbf24', maxWidth: 180, text: t => t.y2kStamp }
            ]
        },
        tpl_love_letter: {
            label: 'Yours Truly — Postcard (3 Foto)',
            count: 3,
            fileSlug: 'yours_truly',
            overlaySrc: 'assets/templates/tpl_love_letter.png',
            width: 368,
            height: 1024,
            outputScale: 2.5,
            slots: [
                { x: 42, y: 166, w: 284, h: 208 },
                { x: 42, y: 394, w: 284, h: 208 },
                { x: 42, y: 622, w: 284, h: 208 }
            ],
            dateStamps: [
                { x: 184, y: 924, align: 'center', size: 10.5, weight: '700', family: '"JetBrains Mono", monospace', color: '#b64a56', maxWidth: 260, text: t => `${t.dateUpper}  •  ${t.time24}` }
            ]
        },
        tpl_about_you: {
            label: 'About You — Koran (1 Foto)',
            count: 1,
            fileSlug: 'about_you',
            overlaySrc: 'assets/templates/tpl_about_you.png',
            width: 682,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 43, y: 293, w: 596, h: 310 }
            ],
            dateStamps: [
                { x: 632, y: 979, align: 'right', size: 11.5, weight: '600', family: 'Georgia, serif', color: '#22201e', maxWidth: 280, text: t => `${t.dateUpper}  •  ${t.time24}` }
            ]
        },
        tpl_best_time: {
            label: 'Best Time — Koran (3 Foto)',
            count: 3,
            fileSlug: 'best_time',
            overlaySrc: 'assets/templates/tpl_best_time.png',
            width: 682,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 47, y: 313, w: 443, h: 312 },
                { x: 193, y: 711, w: 217, h: 218 },
                { x: 422, y: 711, w: 217, h: 218 }
            ],
            dateStamps: [
                { x: 332, y: 129, align: 'center', size: 11.5, weight: '700', family: 'Georgia, serif', color: '#1e293b', maxWidth: 245, text: t => `${t.dateUpper}  •  ${t.time24}` }
            ]
        },
        tpl_night_movie: {
            label: 'Night Movie — Bioskop (6 Foto)',
            count: 6,
            fileSlug: 'night_movie',
            overlaySrc: 'assets/templates/tpl_night_movie.png',
            width: 682,
            height: 1024,
            outputScale: 2,
            slots: [
                { x: 44, y: 253, w: 288, h: 192 },
                { x: 350, y: 253, w: 289, h: 192 },
                { x: 44, y: 460, w: 288, h: 192 },
                { x: 350, y: 460, w: 289, h: 192 },
                { x: 44, y: 667, w: 288, h: 192 },
                { x: 350, y: 667, w: 289, h: 192 }
            ],
            dateStamps: [
                { x: 178.5, y: 161, align: 'center', size: 19.5, weight: '700', family: '"Plus Jakarta Sans", sans-serif', color: '#1e293b', maxWidth: 184, text: t => t.ticketDate },
                { x: 178.5, y: 196, align: 'center', size: 21, weight: '700', family: '"Plus Jakarta Sans", sans-serif', color: '#1e293b', maxWidth: 180, text: t => t.time12 }
            ]
        },
        tpl_maroon_stamp: {
            label: 'Maroon Stamp (4 Foto)',
            count: 4,
            fileSlug: 'maroon_stamp',
            overlaySrc: 'assets/templates/tpl_maroon_stamp.png',
            width: 370,
            height: 1024,
            outputScale: 2.5,
            slots: [
                { x: 56, y: 164, w: 259, h: 164 },
                { x: 56, y: 348, w: 259, h: 164 },
                { x: 56, y: 533, w: 259, h: 164 },
                { x: 56, y: 717, w: 259, h: 164 }
            ],
            dateStamps: [
                { x: 185, y: 956, align: 'center', size: 9.5, weight: '600', family: '"JetBrains Mono", monospace', color: '#7f1d1d', maxWidth: 230, text: t => `${t.dateDot}  •  ${t.time24}` }
            ]
        },
        tpl_archive: {
            label: 'Archive Memory (3 Foto)',
            count: 3,
            fileSlug: 'archive_memory',
            overlaySrc: 'assets/templates/tpl_archive.png',
            width: 357,
            height: 1024,
            outputScale: 2.5,
            slots: [
                { x: 46, y: 119, w: 265, h: 233 },
                { x: 46, y: 365, w: 265, h: 233 },
                { x: 46, y: 612, w: 265, h: 233 }
            ],
            dateStamps: [
                { x: 178.5, y: 107, align: 'center', size: 10, weight: '600', family: '"JetBrains Mono", monospace', color: '#e7dec8', maxWidth: 260, text: t => `${t.dateUpper}  •  ${t.time24}` }
            ]
        },
        tpl_crimson_film: {
            label: 'Crimson Film (3 Foto)',
            count: 3,
            fileSlug: 'crimson_film',
            overlaySrc: 'assets/templates/tpl_crimson_film.png',
            width: 363,
            height: 1024,
            outputScale: 2.5,
            slots: [
                { x: 69, y: 58, w: 231, h: 265 },
                { x: 64, y: 318, w: 242, h: 289 },
                { x: 53, y: 587, w: 246, h: 308 }
            ],
            dateStamps: [
                { x: 181.5, y: 993, align: 'center', size: 10.5, weight: '600', family: '"JetBrains Mono", monospace', color: 'rgba(247, 232, 224, 0.88)', maxWidth: 270, text: t => `${t.dateUpper}  •  ${t.time24}` }
            ]
        },
        tpl_memories: {
            label: 'Memories Ticket (3 Foto)',
            count: 3,
            fileSlug: 'memories_ticket',
            overlaySrc: 'assets/templates/tpl_memories.png',
            width: 307,
            height: 1024,
            outputScale: 2.5,
            slots: [
                { x: 32, y: 223, w: 242, h: 185 },
                { x: 32, y: 416, w: 242, h: 185 },
                { x: 33, y: 609, w: 241, h: 185 }
            ],
            dateStamps: [
                { x: 153.5, y: 877, align: 'center', size: 10.5, weight: '600', family: '"JetBrains Mono", monospace', color: '#4a444a', maxWidth: 230, text: t => `${t.dateUpper}  •  ${t.time24}` }
            ]
        }
    };

    function getLayoutConfig(layout) {
        return LAYOUT_CONFIGS[layout] || LAYOUT_CONFIGS.tpl_night_movie_single;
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

    function buildLayoutGeometry(layout) {
        const cfg = getLayoutConfig(layout);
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
            cfg
        };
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

    function syncSelectedLayoutCard(layoutKey) {
        layoutCards.forEach(c => {
            const match = c.getAttribute('data-layout') === layoutKey;
            c.classList.toggle('active', match);
        });
    }

    function stopGifPreviewLoop() {
        if (gifPreviewTimerId !== null) {
            clearInterval(gifPreviewTimerId);
            gifPreviewTimerId = null;
        }
    }

    function startGifPreviewLoop() {
        stopGifPreviewLoop();
        if (!gifPreviewImg || gifPreviewFrames.length === 0) return;
        gifPreviewFrameIdx = 0;
        gifPreviewImg.src = gifPreviewFrames[0];
        if (gifPreviewFrames.length > 1) {
            gifPreviewTimerId = setInterval(() => {
                if (activeStep !== 3 || editorPreviewMode !== 'gif' || gifPreviewFrames.length === 0) {
                    stopGifPreviewLoop();
                    return;
                }
                gifPreviewFrameIdx = (gifPreviewFrameIdx + 1) % gifPreviewFrames.length;
                gifPreviewImg.src = gifPreviewFrames[gifPreviewFrameIdx];
            }, 340);
        }
    }

    function setEditorPreviewMode(mode) {
        const canMakeGif = capturedFrames.length >= 2;
        editorPreviewMode = (mode === 'gif' && canMakeGif) ? 'gif' : 'photo';

        stageModeBtns.forEach(btn => {
            const isAct = btn.getAttribute('data-stage-mode') === editorPreviewMode;
            btn.classList.toggle('active', isAct);
            btn.setAttribute('aria-selected', String(isAct));
        });

        const showGif = editorPreviewMode === 'gif';
        if (compiledPreviewImg) compiledPreviewImg.classList.toggle('hidden', showGif);
        if (gifPreviewImg) gifPreviewImg.classList.toggle('hidden', !showGif);
        if (gifLiveBadge) gifLiveBadge.classList.toggle('hidden', !showGif);

        if (showGif) {
            gifPreviewFrames = buildTemplateGifSequence().frames;
            startGifPreviewLoop();
        } else {
            stopGifPreviewLoop();
        }
    }

    stageModeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.disabled) return;
            setEditorPreviewMode(btn.getAttribute('data-stage-mode'));
        });
    });

    function updateEditorLayoutUI() {
        const cfg = getLayoutConfig(activeLayout);
        if (editorActiveTag) {
            editorActiveTag.textContent = `Siap Disimpan • ${cfg.count} Pose`;
        }
        updateGifButtonState();
    }

    function updateGifButtonState() {
        const canMakeGif = capturedFrames.length >= 2;
        if (stageGifTab) {
            stageGifTab.disabled = !canMakeGif;
            stageGifTab.title = canMakeGif
                ? 'Lihat preview animasi GIF Boomerang di dalam template'
                : 'Preview GIF memerlukan minimal 2 pose foto';
        }
        if (!canMakeGif && editorPreviewMode === 'gif') {
            setEditorPreviewMode('photo');
        }
        if (!downloadGifBtn || isCompilingGif) return;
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
            stopGifPreviewLoop();
            stopCamera();
        } else if (stepNum === 2) {
            step2.classList.add('active');
            stopGifPreviewLoop();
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
            setEditorPreviewMode('photo');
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

    // Step 1: Combined Category + Pose Count Filter
    function applyCatalogFilters() {
        let visibleCount = 0;
        layoutCards.forEach(card => {
            const cardCat = card.getAttribute('data-category');
            const cardPoses = String(getPhotoCount(card.getAttribute('data-layout')));
            const catMatch = activeCategoryFilter === 'all' || cardCat === activeCategoryFilter;
            const poseMatch = activePoseFilter === 'all' || cardPoses === activePoseFilter;
            const show = catMatch && poseMatch;
            card.classList.toggle('hidden', !show);
            if (show) visibleCount++;
        });
        if (catalogEmptyState) {
            catalogEmptyState.classList.toggle('hidden', visibleCount > 0);
        }
    }

    categoryTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            activeCategoryFilter = tab.getAttribute('data-category') || 'all';
            categoryTabs.forEach(t => {
                const isAct = t === tab;
                t.classList.toggle('active', isAct);
                t.setAttribute('aria-selected', String(isAct));
            });
            applyCatalogFilters();
        });
    });

    poseFilterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            activePoseFilter = btn.getAttribute('data-poses') || 'all';
            poseFilterBtns.forEach(b => {
                const isAct = b === btn;
                b.classList.toggle('active', isAct);
                b.setAttribute('aria-pressed', String(isAct));
            });
            applyCatalogFilters();
        });
    });

    if (resetCatalogFiltersBtn) {
        resetCatalogFiltersBtn.addEventListener('click', () => {
            activeCategoryFilter = 'all';
            activePoseFilter = 'all';
            categoryTabs.forEach(t => {
                const isAll = t.getAttribute('data-category') === 'all';
                t.classList.toggle('active', isAll);
                t.setAttribute('aria-selected', String(isAll));
            });
            poseFilterBtns.forEach(b => {
                const isAll = b.getAttribute('data-poses') === 'all';
                b.classList.toggle('active', isAll);
                b.setAttribute('aria-pressed', String(isAll));
            });
            applyCatalogFilters();
        });
    }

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
        
        // Match viewfinder canvas to crisp HD 4:3 (up to 1280x960)
        const vw = video.videoWidth || 1280;
        const targetW = Math.min(1280, Math.max(960, vw));
        canvas.width = targetW;
        canvas.height = Math.round(targetW * 0.75);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        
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
            
            const hdVideoConstraints = selectedDeviceId
                ? { deviceId: { exact: selectedDeviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
                : { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1080 } };
            const fallbackConstraints = {
                video: selectedDeviceId ? { deviceId: { exact: selectedDeviceId } } : true,
                audio: false
            };
            
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error("API getUserMedia tidak didukung pada browser ini (pastikan koneksi aman HTTPS/localhost)");
            }
            
            // Request Full HD stream first, gracefully falling back on devices with stricter drivers
            let stream;
            try {
                stream = await navigator.mediaDevices.getUserMedia({ video: hdVideoConstraints, audio: false });
            } catch (hdErr) {
                if (hdErr && (hdErr.name === 'OverconstrainedError' || hdErr.name === 'ConstraintNotSatisfiedError')) {
                    stream = await navigator.mediaDevices.getUserMedia(fallbackConstraints);
                } else {
                    throw hdErr;
                }
            }
            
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
            showStudioToast('Sesi foto dibatalkan');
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
            const maxDim = 2048;
            for (let i = 0; i < needed; i++) {
                const srcImg = loadedImgs[i % loadedImgs.length];
                // Preserve original aspect ratio up to 2048px HD so layout slots crop only once
                const srcW = srcImg.naturalWidth || srcImg.width;
                const srcH = srcImg.naturalHeight || srcImg.height;
                const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = Math.max(1, Math.round(srcW * scale));
                tempCanvas.height = Math.max(1, Math.round(srcH * scale));
                const tempCtx = tempCanvas.getContext('2d');
                tempCtx.imageSmoothingEnabled = true;
                tempCtx.imageSmoothingQuality = 'high';
                // Store raw unfiltered frame so filters can be changed non-destructively in Step 3
                tempCtx.drawImage(srcImg, 0, 0, tempCanvas.width, tempCanvas.height);
                capturedFrames.push(tempCanvas);
            }

            cancelCapture();
            sessionCapturedAt = new Date();
            currentSessionGalleryId = sessionCapturedAt.getTime();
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
            skipGrain: true,
            timestamp: new Date()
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
        
        sessionCapturedAt = new Date();
        currentSessionGalleryId = sessionCapturedAt.getTime();
        clearEditorStickers();
        
        // Go straight to Studio Editor (Step 3)
        navigateToStep(3);
    });

    function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function captureFrameFromVideo() {
        // Capture at native HD webcam/phone resolution (capped at 1920px long edge for crisp detail)
        const srcW = video.videoWidth || 1280;
        const srcH = video.videoHeight || 960;
        const maxEdge = 1920;
        const capScale = Math.min(1, maxEdge / Math.max(srcW, srcH));
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = Math.max(1, Math.round(srcW * capScale));
        tempCanvas.height = Math.max(1, Math.round(srcH * capScale));
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.imageSmoothingEnabled = true;
        tempCtx.imageSmoothingQuality = 'high';
        
        // Selfie mirror scale (respect user mirror toggle)
        if (mirrorEnabled) {
            tempCtx.translate(tempCanvas.width, 0);
            tempCtx.scale(-1, 1);
        }
        
        // Store raw unfiltered full-resolution frame so Step 3 filters stay non-destructive & sharp
        tempCtx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);
        
        return tempCanvas;
    }

    // --- Studio Editor re-rendering logic ---
    function buildTemplateGifSequence() {
        if (capturedFrames.length < 2) return { frames: [], gifW: 0, gifH: 0 };
        const geom = buildLayoutGeometry(activeLayout);
        const fitScale = Math.min(1, 500 / geom.width, 740 / geom.height);
        const gifW = Math.max(120, Math.round((geom.width * fitScale) / 2) * 2);
        const gifH = Math.max(120, Math.round((geom.height * fitScale) / 2) * 2);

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
                skipGrain: false,
                drawPlacedStickers: true
            });
            baseFrames.push(frameCanvas.toDataURL('image/jpeg', 0.92));
        }

        // Smooth Boomerang sequence: 0, 1, ..., N-1, N-2, ..., 1
        const frames = [];
        if (baseFrames.length > 2) {
            for (let i = 0; i < baseFrames.length; i++) frames.push(baseFrames[i]);
            for (let i = baseFrames.length - 2; i > 0; i--) frames.push(baseFrames[i]);
        } else {
            frames.push(...baseFrames);
        }
        return { frames, gifW, gifH };
    }

    function refreshEditorPreview() {
        if (capturedFrames.length === 0) return;
        const compiledUrl = compileCollage(capturedFrames);
        compiledPreviewImg.src = compiledUrl;
        if (editorPreviewMode === 'gif' && capturedFrames.length >= 2) {
            gifPreviewFrames = buildTemplateGifSequence().frames;
            startGifPreviewLoop();
        }
    }

    if (applyGrainCheckbox) {
        applyGrainCheckbox.addEventListener('change', refreshEditorPreview);
    }

    // --- Unified Collage & Template Renderer (powers Step 2 Live Preview, Step 3 Export, and Template GIF!) ---
    function renderCollageToCanvas(frames, options = {}) {
        const { width: totalWidth, height: totalHeight, scale = 1, slots, cfg } = buildLayoutGeometry(activeLayout);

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
        sCtx.imageSmoothingEnabled = true;
        sCtx.imageSmoothingQuality = 'high';

        sCtx.save();
        sCtx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

        // Solid white base prevents dark edge bleed on JPEG/GIF export
        sCtx.fillStyle = '#ffffff';
        sCtx.fillRect(0, 0, totalWidth, totalHeight);

        const bleed = Math.ceil(2 * scale);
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

        // Overlay built-in template PNG on top so corners, borders, and masks stay razor sharp
        const templateOverlayImg = cfg.overlayImage || templateImages[activeLayout] || null;
        if (templateOverlayImg) {
            sCtx.drawImage(templateOverlayImg, 0, 0, totalWidth, totalHeight);
        }

        // Draw real-time capture date & time native to this template
        drawTemplateDateStamps(sCtx, cfg, scale, options.timestamp || sessionCapturedAt || new Date());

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
        if (!options.skipGrain && applyGrainCheckbox && applyGrainCheckbox.checked) {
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

    function compileCollage(frames, jpegQuality = 0.94) {
        const stripCanvas = renderCollageToCanvas(frames);
        return stripCanvas.toDataURL('image/jpeg', jpegQuality);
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
                
                resolve(finalCanvas.toDataURL('image/jpeg', 0.97));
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
        return cfg.fileSlug ? `aura_booth_${cfg.fileSlug}` : 'aura_booth';
    }

    // --- Action Button triggers ---
    downloadBtn.addEventListener('click', async () => {
        await ensureActiveTemplateLoaded();
        const hdSourceUrl = capturedFrames.length > 0 ? compileCollage(capturedFrames, 0.97) : compiledPreviewImg.src;
        const finalCollageUrl = await generateFinalCollageWithStickers(hdSourceUrl);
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

        // Instant visual save confirmation
        downloadBtn.innerHTML = '<i data-lucide="check"></i> Foto Tersimpan!';
        safeCreateIcons();
        showStudioToast('Foto berhasil disimpan ke perangkatmu');
        if (downloadBtnFeedbackTimerId !== null) clearTimeout(downloadBtnFeedbackTimerId);
        downloadBtnFeedbackTimerId = setTimeout(() => {
            downloadBtn.innerHTML = '<i data-lucide="download"></i> Download Foto';
            safeCreateIcons();
            downloadBtnFeedbackTimerId = null;
        }, 2000);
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
                const hdSourceUrl = capturedFrames.length > 0 ? compileCollage(capturedFrames, 0.97) : compiledPreviewImg.src;
                const finalCollageUrl = await generateFinalCollageWithStickers(hdSourceUrl);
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

        // Build exact template-aware Boomerang frames (identical to Live Preview GIF!)
        const { frames: gifFrames, gifW, gifH } = buildTemplateGifSequence();

        // Compile animated GIF with exact template dimensions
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
                    showStudioToast('GIF Boomerang berhasil disimpan');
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

    // Global keyboard shortcuts: Escape (close modal / cancel countdown), Space (shutter in Step 2)
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!viewModal.classList.contains('hidden')) {
                viewModal.classList.add('hidden');
            } else if (isCapturing) {
                cancelCapture();
                showStudioToast('Sesi foto dibatalkan');
            }
        } else if (e.code === 'Space' && activeStep === 2 && streamActive && !isCapturing && viewModal.classList.contains('hidden')) {
            const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
            if (!['button', 'select', 'input', 'textarea', 'a'].includes(tag)) {
                e.preventDefault();
                captureBtn.click();
            }
        }
    });

    // --- Startups Setup ---
    syncSelectedLayoutCard(activeLayout);
    updateStepperUI();
    renderGallery();
    // Keep live template clock ticking on Step 2 even before webcam starts
    setInterval(() => {
        if (activeStep === 2 && !streamActive) {
            renderLiveTemplatePreview();
        }
    }, 15000);
});
