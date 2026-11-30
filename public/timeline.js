(() => {
  'use strict';

  const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const easeInOutCubic = (t) => {
    const x = clamp(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const easeOutBack = (t) => {
    const x = clamp(t);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };

  let SCENES_DATA = null;
  let SUBTITLES_DATA = [];
  const PROCESSED_CACHE = new Map();
  const SCENE_REFS = new Map();
  const BEAT_REFS = new Map();

  // Professional Lucide-style & Real Tech Vector SVG Icons (24x24 viewBox, crisp at 4K)
  const SVG_ICONS = {
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    shieldCheck: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    fileText: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/>',
    creditCard: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
    building: '<rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    server: '<rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>',
    brain: '<path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-2.54Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-2.54Z"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    bug: '<path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    globe: '<circle cx="12" cy="12" r="10"/><line x1="2" x2="22" y1="12" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    network: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>',
    checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    skull: '<circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><path d="M8 20v2h8v-2"/><path d="m12.5 17-.5-1-.5 1h1z"/><path d="M16 20a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20"/>',
    scale: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    landmark: '<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
    flask: '<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>',
    linux: '<path d="M12 2c-2.5 0-4 2-4 5 0 1.5.5 3 .5 3s-3 3-3 6c0 2 1.5 3.5 3 4h7c1.5-.5 3-2 3-4 0-3-3-6-3-6s.5-1.5.5-3c0-3-1.5-5-4-5Z"/><circle cx="10.2" cy="6.5" r="0.8" fill="currentColor"/><circle cx="13.8" cy="6.5" r="0.8" fill="currentColor"/><path d="M10.5 9h3"/>',
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12 18.5 5.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
    wireshark: '<path d="M3 16c4 0 5-10 10-10 2 0 2 5 4 7 1.5 1.5 3 3 4 3"/><path d="M3 19h18"/>',
    burp: '<path d="M12 2 4 6v6c0 5 3.5 9 8 10 4.5-1 8-5 8-10V6l-8-4Z"/><path d="M8 12h8"/><path d="m13 9 3 3-3 3"/>',
    metasploit: '<polygon points="12 2 21 7 21 17 12 22 3 17 3 7 12 2"/><path d="M8 15V9l4 4 4-4v6"/>',
    python: '<path d="M12 3c-3 0-4 1.2-4 3v2h4v1H6c-2 0-3 1.5-3 4s1 4 3 4h2v-2c0-2 1.2-3 3-3h4c1.5 0 2.5-1 2.5-2.5V6c0-1.8-1.5-3-5.5-3Z"/><path d="M12 21c3 0 4-1.2 4-3v-2h-4v-1h6c2 0 3-1.5 3-4s-1-4-3-4h-2v2c0 2-1.2 3-3 3H9c-1.5 0-2.5 1-2.5 2.5V18c0 1.8 1.5 3 5.5 3Z"/>',
    owasp: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><text x="12" y="15" text-anchor="middle" font-size="8" font-weight="bold" fill="currentColor" stroke="none">10</text>',
  };

  const ACCENT_PALETTE = {
    cyan: { color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.16)', border: 'rgba(56, 189, 248, 0.65)', glow: 'rgba(56, 189, 248, 0.35)' },
    indigo: { color: '#818cf8', bg: 'rgba(129, 140, 248, 0.16)', border: 'rgba(129, 140, 248, 0.65)', glow: 'rgba(129, 140, 248, 0.35)' },
    emerald: { color: '#34d399', bg: 'rgba(52, 211, 153, 0.16)', border: 'rgba(52, 211, 153, 0.65)', glow: 'rgba(52, 211, 153, 0.35)' },
    amber: { color: '#fbbf24', bg: 'rgba(251, 191, 36, 0.16)', border: 'rgba(251, 191, 36, 0.65)', glow: 'rgba(251, 191, 36, 0.35)' },
    rose: { color: '#fb7185', bg: 'rgba(251, 113, 133, 0.16)', border: 'rgba(251, 113, 133, 0.68)', glow: 'rgba(251, 113, 133, 0.38)' },
  };

  const POS_COORDS = {
    top_left: { left: '140px', top: '240px' },
    mid_left: { left: '140px', top: '420px' },
    bottom_left: { left: '140px', top: '600px' },
    top_center: { left: '1540px', top: '220px' },
    top_right: { right: '140px', top: '240px' },
    mid_right: { right: '140px', top: '420px' },
    bottom_right: { right: '140px', top: '600px' },
    left_1: { left: '140px', top: '250px' },
    left_2: { left: '140px', top: '410px' },
    left_3: { left: '140px', top: '570px' },
    left_4: { left: '140px', top: '730px' },
    right_1: { right: '140px', top: '250px' },
    right_2: { right: '140px', top: '410px' },
    right_3: { right: '140px', top: '570px' },
    col_1: { left: '520px', top: '260px' },
    col_2: { left: '1620px', top: '260px' },
    col_3: { right: '520px', top: '260px' },
  };

  async function loadAndKeyAsset(src, keyMode) {
    const cacheKey = `${src}|${keyMode}`;
    if (PROCESSED_CACHE.has(cacheKey)) return PROCESSED_CACHE.get(cacheKey);
    if (keyMode === 'none') {
      PROCESSED_CACHE.set(cacheKey, src);
      return src;
    }

    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      el.src = src;
    });

    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);

    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const total = w * h;

    if (w === 1024 && h === 1024) {
      for (let py = h - 52; py < h; py++) {
        for (let px = w - 52; px < w; px++) {
          const idx = (py * w + px) * 4;
          d[idx] = 255; d[idx + 1] = 255; d[idx + 2] = 255; d[idx + 3] = 0;
        }
      }
    }

    const isNearWhite = (idx) => {
      const r = d[idx], g = d[idx + 1], b = d[idx + 2];
      return Math.min(r, g, b) > 228 && (Math.max(r, g, b) - Math.min(r, g, b)) < 26;
    };

    if (keyMode === 'floodfill') {
      const visited = new Uint8Array(total);
      const bgMask = new Uint8Array(total);
      const queue = new Int32Array(total);
      let head = 0, tail = 0;
      const pushIfBg = (x, y) => {
        const p = y * w + x;
        if (visited[p]) return;
        visited[p] = 1;
        if (isNearWhite(p * 4)) { bgMask[p] = 1; queue[tail++] = p; }
      };
      for (let x = 0; x < w; x++) { pushIfBg(x, 0); pushIfBg(x, h - 1); }
      for (let y = 1; y < h - 1; y++) { pushIfBg(0, y); pushIfBg(w - 1, y); }

      while (head < tail) {
        const p = queue[head++];
        const x = p % w, y = (p - x) / w;
        if (x > 0) pushIfBg(x - 1, y);
        if (x < w - 1) pushIfBg(x + 1, y);
        if (y > 0) pushIfBg(x, y - 1);
        if (y < h - 1) pushIfBg(x, y + 1);
      }

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const p = y * w + x, idx = p * 4;
          if (bgMask[p]) {
            d[idx + 3] = 0;
          } else {
            let bgNeighbors = 0;
            if (x > 0 && bgMask[p - 1]) bgNeighbors++;
            if (x < w - 1 && bgMask[p + 1]) bgNeighbors++;
            if (y > 0 && bgMask[p - w]) bgNeighbors++;
            if (y < h - 1 && bgMask[p + w]) bgNeighbors++;
            if (bgNeighbors > 0) {
              const lum = (d[idx] + d[idx + 1] + d[idx + 2]) / 3;
              if (lum > 205) d[idx + 3] = Math.round(d[idx + 3] * clamp((245 - lum) / 40, 0.15, 0.85));
            }
          }
        }
      }
    } else if (keyMode === 'global') {
      for (let p = 0; p < total; p++) {
        const idx = p * 4;
        const r = d[idx], g = d[idx + 1], b = d[idx + 2];
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        const lum = (r + g + b) / 3;
        if (lum > 240 && sat < 24) d[idx + 3] = 0;
        else if (lum > 218 && sat < 34) d[idx + 3] = Math.round(d[idx + 3] * clamp((242 - lum) / 24, 0, 1));
      }
    }

    ctx.putImageData(imgData, 0, 0);
    const outUrl = canvas.toDataURL('image/png');
    PROCESSED_CACHE.set(cacheKey, outUrl);
    return outUrl;
  }

  function createSvgOverlay(svgType) {
    if (!svgType) return null;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 3840 2160');
    svg.setAttribute('class', 'svg-overlay');
    svg.style.zIndex = '50';

    if (svgType === 'orbit_ring' || svgType === 'shield_aura') {
      svg.innerHTML = `
        <defs>
          <linearGradient id="cyanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.8"/>
            <stop offset="100%" stop-color="#818cf8" stop-opacity="0.18"/>
          </linearGradient>
        </defs>
        <g class="svg-anim-ring" transform="translate(1920, 1060)">
          <circle r="540" fill="none" stroke="url(#cyanGrad)" stroke-width="3.5" stroke-dasharray="28 18" />
          <circle r="630" fill="none" stroke="rgba(56,189,248,0.22)" stroke-width="2" />
        </g>`;
    } else if (svgType === 'alert_pulse') {
      svg.innerHTML = `
        <g class="svg-anim-alert" transform="translate(1920, 1060)">
          <circle r="480" fill="none" stroke="rgba(248,113,113,0.58)" stroke-width="4" />
          <circle r="620" fill="none" stroke="rgba(239,68,68,0.28)" stroke-width="2.5" stroke-dasharray="18 14" />
        </g>`;
    } else if (svgType === 'connection_arc') {
      svg.innerHTML = `
        <g class="svg-anim-arc">
          <path d="M 1320 1050 Q 1920 720 2520 1050" fill="none" stroke="rgba(56,189,248,0.55)" stroke-width="4" stroke-dasharray="16 14" />
          <path d="M 1320 1050 Q 1920 1380 2520 1050" fill="none" stroke="rgba(56,189,248,0.32)" stroke-width="3" stroke-dasharray="10 14" />
        </g>`;
    } else if (svgType === 'three_spotlights') {
      svg.innerHTML = `
        <defs>
          <linearGradient id="spotGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <polygon class="spot-1" points="1450,0 1650,0 1760,1750 1340,1750" fill="url(#spotGrad)" opacity="0" />
        <polygon class="spot-2" points="1820,0 2020,0 2140,1750 1700,1750" fill="url(#spotGrad)" opacity="0" />
        <polygon class="spot-3" points="2190,0 2390,0 2510,1750 2080,1750" fill="url(#spotGrad)" opacity="0" />`;
    } else if (svgType === 'scope_brackets') {
      svg.innerHTML = `
        <g class="svg-anim-brackets" stroke="#22d3ee" stroke-width="6" fill="none" stroke-linecap="round">
          <path d="M 1060 660 L 1060 580 L 1140 580" />
          <path d="M 2240 580 L 2320 580 L 2320 660" />
          <path d="M 1060 1460 L 1060 1540 L 1140 1540" />
          <path d="M 2240 1540 L 2320 1540 L 2320 1460" />
        </g>`;
    } else if (svgType === 'split_zone') {
      svg.innerHTML = `
        <defs>
          <linearGradient id="splitRed" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="rgba(239,68,68,0.22)"/>
            <stop offset="100%" stop-color="rgba(239,68,68,0)"/>
          </linearGradient>
          <linearGradient id="splitBlue" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="rgba(56,189,248,0)"/>
            <stop offset="100%" stop-color="rgba(56,189,248,0.22)"/>
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="1920" height="2160" fill="url(#splitRed)" />
        <rect x="1920" y="0" width="1920" height="2160" fill="url(#splitBlue)" />`;
    } else if (svgType === 'subscribe_cta') {
      svg.innerHTML = `
        <g class="svg-anim-cta" transform="translate(1920, 1520)">
          <rect x="-340" y="-92" width="680" height="184" rx="92" fill="rgba(15, 23, 42, 0.88)" stroke="rgba(251, 191, 36, 0.8)" stroke-width="4" />
          <circle cx="-215" cy="0" r="46" fill="#ef4444" />
          <polygon points="-228,-20 -228,20 -194,0" fill="#ffffff" />
          <text x="-135" y="18" fill="#ffffff" font-family="Inter, sans-serif" font-size="56" font-weight="800" letter-spacing="4">SUBSCRIBE</text>
          <g transform="translate(235, 0)">
            <path d="M-18,12 L18,12 L14,4 L14,-6 C14,-15 8,-22 0,-22 C-8,-22 -14,-15 -14,-6 L-14,4 Z" fill="#fbbf24" />
            <circle cx="0" cy="18" r="5" fill="#fbbf24" />
          </g>
        </g>`;
    }
    return svg;
  }

  function getFilterCss(filterName, localT = 0) {
    const glowBreath = 0.85 + Math.sin(localT * 2.1) * 0.15;
    switch (filterName) {
      case 'cool_blue':
        return `drop-shadow(0 0 ${(42 * glowBreath).toFixed(1)}px rgba(56, 189, 248, 0.72)) brightness(1.05)`;
      case 'harsh_red':
        return `drop-shadow(0 0 ${(48 * glowBreath).toFixed(1)}px rgba(239, 68, 68, 0.88)) sepia(0.35) hue-rotate(-30deg) saturate(1.4)`;
      case 'amber_neutral':
        return `drop-shadow(0 0 ${(38 * glowBreath).toFixed(1)}px rgba(245, 158, 11, 0.6))`;
      case 'dim_out_scope':
        return 'brightness(0.45) saturate(0.35) blur(2px)';
      case 'dim_inert':
        return 'brightness(0.5) saturate(0.3)';
      default:
        return `drop-shadow(0 24px 48px rgba(0, 0, 0, 0.45)) drop-shadow(0 0 ${(22 * glowBreath).toFixed(1)}px rgba(56, 189, 248, 0.18))`;
    }
  }

  async function initTimeline() {
    const [scenesRes, subsRes] = await Promise.all([
      fetch('scenes.json').then((r) => r.json()),
      fetch('subtitles.json').then((r) => r.json()),
    ]);
    SCENES_DATA = scenesRes;
    SUBTITLES_DATA = subsRes;

    const uniqueAssets = new Map();
    for (const scene of SCENES_DATA.scenes) {
      for (const layer of scene.layers) {
        const k = `${layer.src}|${layer.keyMode}`;
        if (!uniqueAssets.has(k)) uniqueAssets.set(k, { src: layer.src, keyMode: layer.keyMode });
      }
    }

    await Promise.all(
      Array.from(uniqueAssets.values()).map(({ src, keyMode }) => loadAndKeyAsset(src, keyMode))
    );

    const root = document.getElementById('scenes-root');
    const beatsLayer = document.getElementById('beats-layer');

    for (const scene of SCENES_DATA.scenes) {
      const container = document.createElement('div');
      container.className = 'scene-container';
      container.dataset.sceneId = scene.id;

      const rig = document.createElement('div');
      rig.className = 'camera-rig';
      container.appendChild(rig);

      const layerRefs = [];
      for (const layer of scene.layers) {
        const processedSrc = PROCESSED_CACHE.get(`${layer.src}|${layer.keyMode}`);
        const img = document.createElement('img');
        img.src = processedSrc;
        img.draggable = false;

        if (layer.category === 'BACKGROUND PLATE') {
          img.className = 'layer-bg';
          img.style.zIndex = String(layer.zIndex);
          rig.appendChild(img);
          const scrim = document.createElement('div');
          scrim.className = 'scene-scrim';
          scrim.style.zIndex = String(layer.zIndex + 2);
          scrim.style.opacity = String(scene.scrim ?? 0.25);
          rig.appendChild(scrim);
        } else if (layer.category === 'ATMOSPHERIC ASSET') {
          img.className = 'layer-atmo';
          img.style.zIndex = String(layer.zIndex);
          rig.appendChild(img);
        } else {
          img.className = 'layer-node';
          img.style.zIndex = String(layer.zIndex);
          img.style.width = '1024px';
          img.style.height = '1024px';
          img.style.marginLeft = '-512px';
          img.style.marginTop = '-512px';
          img.style.transformOrigin = layer.anchor || '50% 50%';
          img.style.filter = getFilterCss(layer.filter, 0);
          rig.appendChild(img);
        }

        layerRefs.push({ el: img, cfg: layer });
      }

      // Living ambient light-sweep & subtle scanline so hold phases never feel static
      const sweepEl = document.createElement('div');
      sweepEl.className = 'ambient-sweep';
      rig.appendChild(sweepEl);

      const scanEl = document.createElement('div');
      scanEl.className = 'ambient-scanline';
      rig.appendChild(scanEl);

      const svgEl = createSvgOverlay(scene.svg);
      if (svgEl) rig.appendChild(svgEl);

      root.appendChild(container);
      SCENE_REFS.set(scene.id, { container, rig, layers: layerRefs, svgEl, sweepEl, scanEl });

      const beatEls = [];
      for (const beat of (scene.subBeats || [])) {
        const pal = ACCENT_PALETTE[beat.accent] || ACCENT_PALETTE.cyan;
        const pos = POS_COORDS[beat.pos] || POS_COORDS.top_right;
        const card = document.createElement('div');
        card.className = 'beat-card';
        card.style.display = 'none';
        card.style.setProperty('--accent-color', pal.color);
        card.style.setProperty('--accent-bg', pal.bg);
        card.style.setProperty('--accent-border', pal.border);
        card.style.setProperty('--accent-glow', pal.glow);
        Object.assign(card.style, pos);

        const iconBody = SVG_ICONS[beat.icon] || SVG_ICONS.shield;
        card.innerHTML = `
          <div class="beat-icon-box">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${iconBody}</svg>
          </div>
          <span class="beat-label">${beat.label}</span>
        `;
        beatsLayer.appendChild(card);
        beatEls.push({ el: card, beat });
      }
      BEAT_REFS.set(scene.id, beatEls);
    }

    window.__VIDEO_DURATION__ = SCENES_DATA.duration;
    window.__VIDEO_FPS__ = SCENES_DATA.fps;
    window.__READY__ = true;
    setFrame(0);
  }

  function applySceneAtTime(scene, t) {
    const ref = SCENE_REFS.get(scene.id);
    if (!ref) return;

    const dur = Math.max(0.001, scene.renderEnd - scene.start);
    const localT = t - scene.start;
    const progress = clamp(localT / dur);
    const eased = easeInOutCubic(progress);

    const trDur = scene.transition?.duration ?? 0.45;
    let sceneOpacity = 1;
    if (localT < trDur && scene.id !== 'scene_001' && scene.transition?.type !== 'hard-cut') {
      sceneOpacity = easeOutCubic(localT / trDur);
    }
    const timeToEnd = scene.renderEnd - t;
    if (timeToEnd < trDur && scene.id !== 'scene_038' && scene.transition?.type !== 'hard-cut') {
      sceneOpacity = Math.min(sceneOpacity, easeOutCubic(timeToEnd / trDur));
    }

    ref.container.style.visibility = 'visible';
    ref.container.style.opacity = String(sceneOpacity);

    // Subtle micro-punch when a subBeat triggers
    let beatPunch = 0;
    const beats = scene.subBeats || [];
    for (let i = 0; i < beats.length; i++) {
      const dt = t - beats[i].time;
      if (dt >= 0 && dt < 0.45) {
        beatPunch = Math.sin((dt / 0.45) * Math.PI) * 0.015;
      }
    }

    // Continuous organic camera breathing during hold phases (never frozen!)
    const cam = scene.camera || {};
    const breathScale = Math.sin(localT * 0.85) * 0.008;
    const breathRotY = Math.sin(localT * 0.55) * 0.85;
    const breathRotX = Math.cos(localT * 0.45) * 0.55;
    const camScale = lerp(cam.startScale ?? 1.03, cam.endScale ?? 1.09, eased) + beatPunch + breathScale;
    const camX = lerp(cam.startX ?? 0, cam.endX ?? 0, eased) + Math.sin(localT * 0.6) * 14;
    const camY = lerp(cam.startY ?? 0, cam.endY ?? 0, eased) + Math.cos(localT * 0.5) * 10;
    const camRotY = lerp(cam.startRotateY ?? 0, cam.endRotateY ?? 0, eased) + breathRotY;
    const camRotX = lerp(cam.startRotateX ?? 0, cam.endRotateX ?? 0, eased) + breathRotX;

    ref.rig.style.transform = `translate3d(${camX.toFixed(2)}px, ${camY.toFixed(2)}px, 0) scale(${camScale.toFixed(4)}) rotateX(${camRotX.toFixed(3)}deg) rotateY(${camRotY.toFixed(3)}deg)`;

    // Periodic diagonal light-sweep & subtle vertical scanline during hold
    const sweepCycle = (localT % 5.5) / 5.5;
    const sweepX = lerp(-40, 140, easeInOutCubic(sweepCycle));
    ref.sweepEl.style.background = `radial-gradient(circle at ${sweepX.toFixed(1)}% 42%, rgba(56, 189, 248, 0.11) 0%, rgba(56, 189, 248, 0) 42%)`;

    const scanY = ((localT * 180) % 2160);
    ref.scanEl.style.transform = `translate3d(0, ${scanY.toFixed(1)}px, 0)`;
    ref.scanEl.style.opacity = String(0.18 + Math.sin(localT * 1.8) * 0.08);

    for (const { el, cfg } of ref.layers) {
      if (cfg.category === 'BACKGROUND PLATE') {
        const bgParallaxX = -camX * 0.65;
        const bgParallaxY = -camY * 0.65;
        el.style.transform = `translate3d(${bgParallaxX.toFixed(2)}px, ${bgParallaxY.toFixed(2)}px, 0px) scale(1.06)`;
        continue;
      }

      if (cfg.category === 'ATMOSPHERIC ASSET') {
        const driftSpeed = cfg.hold === 'drift_up_fast' ? 32 : 18;
        const py = -(localT * driftSpeed) % 160;
        const px = Math.sin(localT * 0.75) * 26;
        el.style.opacity = String((cfg.opacity ?? 0.85) * (0.85 + Math.sin(localT * 1.9) * 0.15));
        el.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 40px) scale(${(cfg.scale ?? 1.08) + Math.sin(localT * 0.9) * 0.015})`;
        continue;
      }

      const entDur = 0.50;
      let entOpacity = cfg.opacity ?? 1.0;
      let entX = 0, entY = 0, entScale = 1.0;

      if (cfg.entrance === 'scale_fade') {
        const p = easeOutBack(clamp(localT / entDur));
        entScale = lerp(0.86, 1.0, p);
        entOpacity *= easeOutCubic(clamp(localT / 0.35));
      } else if (cfg.entrance === 'impact_snap') {
        const p = easeOutBack(clamp(localT / 0.25));
        entScale = lerp(1.22, 1.0, p);
        entOpacity *= easeOutCubic(clamp(localT / 0.15));
      } else if (cfg.entrance === 'slide_left') {
        const p = easeOutCubic(clamp(localT / entDur));
        entX = lerp(-140, 0, p);
        entOpacity *= p;
      } else if (cfg.entrance === 'slide_right') {
        const p = easeOutCubic(clamp(localT / entDur));
        entX = lerp(140, 0, p);
        entOpacity *= p;
      } else if (cfg.entrance === 'slide_up') {
        const p = easeOutCubic(clamp(localT / entDur));
        entY = lerp(110, 0, p);
        entOpacity *= p;
      } else if (cfg.entrance === 'slide_down') {
        const p = easeOutCubic(clamp(localT / entDur));
        entY = lerp(-110, 0, p);
        entOpacity *= p;
      } else if (cfg.entrance === 'scale_in_delay') {
        const p = easeOutBack(clamp((localT - 0.8) / 0.6));
        entScale = lerp(0.82, 1.0, p);
        entOpacity *= clamp((localT - 0.8) / 0.4);
      }

      // Continuous living hold-phase motion (adds subtle 3D float + breathing to ALL layers)
      let holdX = Math.sin(localT * 0.9 + cfg.x * 0.005) * 6;
      let holdY = Math.sin(localT * 1.45 + cfg.x * 0.01) * 13;
      let holdScale = 1.0 + Math.sin(localT * 1.8 + cfg.y * 0.01) * 0.012;
      let holdRotY = Math.sin(localT * 0.8 + cfg.x * 0.004) * 3.5;
      let holdRotZ = 0;

      const h = cfg.hold;
      if (h === 'rotateY_gentle') {
        holdRotY = Math.sin(localT * 1.15) * 16;
      } else if (h === 'float_3d') {
        holdRotY = Math.sin(localT * 1.0) * 9;
      } else if (h === 'pulse_calm' || h === 'pulse_bright') {
        holdScale = 1 + Math.sin(localT * 2.4) * 0.03;
      } else if (h === 'pulse_red' || h === 'flicker_red') {
        holdScale = 1 + Math.sin(localT * 5.0) * 0.028;
        entOpacity *= 0.88 + Math.sin(localT * 11.0) * 0.12;
      } else if (h === 'orbit_shield') {
        const angle = localT * 0.95;
        holdX = Math.cos(angle) * 340 - cfg.x;
        holdY = Math.sin(angle) * 120;
        holdScale = 0.85 + Math.sin(angle) * 0.18;
      } else if (h === 'swing_open') {
        holdRotY = lerp(0, -14, easeInOutCubic(clamp(localT / 4.0))) + Math.sin(localT * 1.2) * 2;
      } else if (h === 'sway_scan') {
        holdRotZ = Math.sin(localT * 1.3) * 9;
      } else if (h === 'track_right') {
        holdX = lerp(0, 260, easeInOutCubic(progress));
      } else if (h === 'rotate_slow' || h === 'rotate_radar') {
        holdRotZ = (localT * (h === 'rotate_radar' ? 30 : 14)) % 360;
      } else if (h === 'tilt_to_blue') {
        holdRotZ = lerp(-6, 5, easeInOutCubic(clamp(localT / 5.0))) + Math.sin(localT * 1.4) * 1.2;
      } else if (h === 'tighten_scope') {
        holdScale = lerp(1.06, 0.92, easeInOutCubic(clamp(localT / 3.0))) + Math.sin(localT * 2.2) * 0.015;
      } else if (h === 'scan_sweep') {
        holdX = Math.sin(localT * 1.15) * 180;
        holdY = Math.cos(localT * 0.85) * 95;
      } else if (h === 'focus_lock') {
        holdX = lerp(90, 0, easeOutCubic(clamp(localT / 2.5))) + Math.sin(localT * 1.5) * 8;
        holdScale = lerp(0.95, 1.06, easeOutCubic(clamp(localT / 2.5))) + Math.sin(localT * 2.4) * 0.015;
      } else if (h === 'settle_level') {
        holdRotZ = Math.sin(localT * 2.5) * Math.max(0.15, 1 - localT / 3.0) * 8;
      } else if (h === 'flow_pulse') {
        holdX = Math.sin(localT * 1.6) * 26;
        holdScale = 1 + Math.sin(localT * 3.0) * 0.02;
      } else if (h === 'lock_snap') {
        holdScale = lerp(1.12, 1.0, easeOutBack(clamp(localT / 1.2))) + Math.sin(localT * 2.0) * 0.015;
      } else if (h && h.startsWith('seq_glow_')) {
        const idx = parseInt(h.split('_')[2], 10);
        const phase = localT - idx * 1.5;
        holdScale = (phase > 0 && phase < 2.0) ? 1.07 : (1.0 + Math.sin(localT * 1.8 + idx) * 0.015);
      }

      const depthParallax = cfg.zIndex >= 40 ? 0.14 : 0.06;
      const px = cfg.x + entX + holdX + camX * depthParallax;
      const py = cfg.y + entY + holdY + camY * depthParallax;
      const sc = (cfg.scale ?? 0.7) * entScale * holdScale;
      const flip = cfg.flipX ? -1 : 1;

      el.style.opacity = String(clamp(entOpacity));
      el.style.filter = getFilterCss(cfg.filter, localT);
      el.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) scale(${(sc * flip).toFixed(4)}, ${sc.toFixed(4)}) rotateY(${holdRotY.toFixed(2)}deg) rotateZ(${holdRotZ.toFixed(2)}deg)`;
    }

    if (ref.svgEl) {
      const ring = ref.svgEl.querySelector('.svg-anim-ring');
      if (ring) ring.setAttribute('transform', `translate(1920, 1060) rotate(${(localT * 14).toFixed(2)})`);
      const alert = ref.svgEl.querySelector('.svg-anim-alert');
      if (alert) {
        const s = 1 + (localT % 1.2) * 0.22;
        alert.setAttribute('transform', `translate(1920, 1060) scale(${s.toFixed(3)})`);
        alert.style.opacity = String(1 - (localT % 1.2) / 1.2);
      }
      if (scene.svg === 'three_spotlights') {
        const s1 = ref.svgEl.querySelector('.spot-1');
        const s2 = ref.svgEl.querySelector('.spot-2');
        const s3 = ref.svgEl.querySelector('.spot-3');
        if (s1) s1.setAttribute('opacity', String(clamp((localT - 0.5) / 0.6) * (0.85 + Math.sin(localT * 2.0) * 0.15)));
        if (s2) s2.setAttribute('opacity', String(clamp((localT - 2.0) / 0.6) * (0.85 + Math.sin(localT * 2.0 + 1) * 0.15)));
        if (s3) s3.setAttribute('opacity', String(clamp((localT - 3.5) / 0.6) * (0.85 + Math.sin(localT * 2.0 + 2) * 0.15)));
      }
      const cta = ref.svgEl.querySelector('.svg-anim-cta');
      if (cta) {
        const p = easeOutBack(clamp((localT - 0.6) / 0.6));
        const pulse = 1 + Math.sin(localT * 3.0) * 0.025;
        cta.setAttribute('transform', `translate(1920, 1520) scale(${(p * pulse).toFixed(3)})`);
      }
    }

    // Animate kinetic sub-beat cards with continuous floating & sheen shimmer during hold
    const beatList = BEAT_REFS.get(scene.id) || [];
    let latestActiveIdx = -1;
    for (let i = 0; i < beatList.length; i++) {
      if (t >= beatList[i].beat.time) latestActiveIdx = i;
    }

    for (let i = 0; i < beatList.length; i++) {
      const { el, beat } = beatList[i];
      const dt = t - beat.time;
      if (dt < 0) {
        el.style.display = 'none';
      } else {
        el.style.display = 'flex';
        const enterP = easeOutBack(clamp(dt / 0.38));
        const isCurrent = i === latestActiveIdx;
        el.classList.toggle('is-active', isCurrent);

        const targetOp = (isCurrent ? 1.0 : 0.76) * sceneOpacity * clamp(dt / 0.22);
        const enterY = lerp(28, 0, clamp(dt / 0.32));
        const idleFloatY = Math.sin(dt * 1.9 + i * 1.3) * 5.5;
        const idleBreathScale = isCurrent ? (1.03 + Math.sin(dt * 2.8) * 0.012) : 0.98;
        const sc = lerp(0.88, idleBreathScale, enterP);

        // Periodic glass sheen sweep across the card every 4.2s
        const sheenPhase = (dt % 4.2) / 1.1;
        const sheenX = sheenPhase <= 1.0 ? lerp(-120, 140, easeInOutCubic(sheenPhase)) : -120;
        el.style.setProperty('--sheen-x', `${sheenX.toFixed(1)}%`);

        el.style.opacity = String(clamp(targetOp));
        el.style.transform = `translate3d(0, ${(enterY + idleFloatY).toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
      }
    }
  }

  window.setFrame = function setFrame(timeSeconds) {
    if (!SCENES_DATA) return;
    const t = clamp(timeSeconds, 0, SCENES_DATA.duration);

    let activeBadge = null;
    for (const scene of SCENES_DATA.scenes) {
      const ref = SCENE_REFS.get(scene.id);
      const isVisible = t >= scene.start && t <= scene.renderEnd;
      if (isVisible) {
        applySceneAtTime(scene, t);
        if (scene.badge) activeBadge = scene.badge;
      } else {
        if (ref) { ref.container.style.visibility = 'hidden'; ref.container.style.opacity = '0'; }
        const beatList = BEAT_REFS.get(scene.id) || [];
        for (const b of beatList) b.el.style.display = 'none';
      }
    }

    const badgeEl = document.getElementById('chapter-badge');
    const badgeTextEl = document.getElementById('chapter-badge-text');
    if (activeBadge) {
      badgeTextEl.textContent = activeBadge;
      badgeEl.style.opacity = '1';
    } else {
      badgeEl.style.opacity = '0';
    }

    const capEl = document.getElementById('caption-text');
    let currentSub = null;
    for (let i = 0; i < SUBTITLES_DATA.length; i++) {
      const s = SUBTITLES_DATA[i];
      if (t >= s.start && t <= s.end) {
        currentSub = s;
        break;
      }
    }

    if (currentSub) {
      capEl.textContent = currentSub.text;
      const fadeIn = clamp((t - currentSub.start) / 0.14);
      const fadeOut = clamp((currentSub.end - t) / 0.14);
      capEl.style.opacity = String(Math.min(fadeIn, fadeOut));
      capEl.style.transform = `translate3d(0, ${((1 - fadeIn) * 14).toFixed(1)}px, 0)`;
    } else {
      capEl.style.opacity = '0';
    }
  };

  initTimeline().catch((err) => {
    console.error('Timeline init failed:', err);
    window.__INIT_ERROR__ = String(err);
  });
})();