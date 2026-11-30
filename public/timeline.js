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

  const SVG_ICONS = {
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    shieldCheck: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    fileText: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/>',
    creditCard: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
    building: '<rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    server: '<rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>',
    brain: '<path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-2.54Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-2.54Z"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    bug: '<path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    globe: '<circle cx="12" cy="12" r="10"/><line x1="2" x2="22" y1="12" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    network: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>',
    checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    skull: '<circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><path d="M8 20v2h8v-2"/><path d="M16 20a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20"/>',
    scale: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/>',
    landmark: '<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/>',
    flask: '<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/>',
    linux: '<path d="M12 2c-2.5 0-4 2-4 5 0 1.5.5 3 .5 3s-3 3-3 6c0 2 1.5 3.5 3 4h7c1.5-.5 3-2 3-4 0-3-3-6-3-6s.5-1.5.5-3c0-3-1.5-5-4-5Z"/>',
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12 18.5 5.5"/>',
    wireshark: '<path d="M3 16c4 0 5-10 10-10 2 0 2 5 4 7 1.5 1.5 3 3 4 3"/><path d="M3 19h18"/>',
    burp: '<path d="M12 2 4 6v6c0 5 3.5 9 8 10 4.5-1 8-5 8-10V6l-8-4Z"/><path d="M8 12h8"/>',
    metasploit: '<polygon points="12 2 21 7 21 17 12 22 3 17 3 7 12 2"/><path d="M8 15V9l4 4 4-4v6"/>',
    python: '<path d="M12 3c-3 0-4 1.2-4 3v2h4v1H6c-2 0-3 1.5-3 4s1 4 3 4h2v-2c0-2 1.2-3 3-3h4c1.5 0 2.5-1 2.5-2.5V6c0-1.8-1.5-3-5.5-3Z"/>',
    owasp: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  };

  const POS_COORDS = {
    top_left: { left: '140px', top: '240px' },
    mid_left: { left: '140px', top: '430px' },
    bottom_left: { left: '140px', top: '620px' },
    top_center: { left: '1500px', top: '220px' },
    top_right: { right: '140px', top: '240px' },
    mid_right: { right: '140px', top: '430px' },
    bottom_right: { right: '140px', top: '620px' },
    left_1: { left: '140px', top: '250px' },
    left_2: { left: '140px', top: '430px' },
    left_3: { left: '140px', top: '610px' },
    left_4: { left: '140px', top: '790px' },
    right_1: { right: '140px', top: '250px' },
    right_2: { right: '140px', top: '430px' },
    right_3: { right: '140px', top: '610px' },
    col_1: { left: '440px', top: '250px' },
    col_2: { left: '1560px', top: '250px' },
    col_3: { right: '440px', top: '250px' },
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
          if (bgMask[p]) d[idx + 3] = 0;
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

    SCENES_DATA.scenes.forEach((scene, sIdx) => {
      const container = document.createElement('div');
      container.className = 'scene-container';
      container.dataset.sceneId = scene.id;

      const rig = document.createElement('div');
      rig.className = 'camera-rig';
      container.appendChild(rig);

      // Anthropic-style 3D Editorial Workspace Window framing the visual stage
      const win = document.createElement('div');
      win.className = 'editorial-window';
      const chapterTitle = scene.badge || `Scene ${String(sIdx + 1).padStart(2, '0')}`;
      const meaningShort = (scene.narrationMeaning || '').slice(0, 72);

      win.innerHTML = `
        <aside class="editorial-sidebar">
          <div>
            <div class="window-dots">
              <span class="window-dot"></span><span class="window-dot"></span><span class="window-dot"></span>
            </div>
            <div class="sidebar-brand-pill">
              <div class="sidebar-brand-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z"/></svg>
              </div>
              <span style="font-size:34px;font-weight:600;color:#141413;">CyberBrief</span>
            </div>
            <div class="sidebar-nav-item active">Overview</div>
            <div class="sidebar-nav-item">Architecture</div>
            <div class="sidebar-nav-item">Telemetry</div>
            <div class="sidebar-nav-item">Guardrails</div>
          </div>
          <div class="sidebar-status">
            <div style="font-family:'JetBrains Mono',monospace;font-size:24px;color:#5E7A6B;margin-bottom:8px;">● VERIFIED SCOPE</div>
            <div style="font-size:28px;font-weight:600;color:#141413;">${chapterTitle}</div>
          </div>
        </aside>
        <main class="editorial-main">
          <div class="editorial-header">
            <div>
              <div class="editorial-kicker">${chapterTitle}</div>
              <h2 class="editorial-title">${meaningShort}</h2>
            </div>
            <span class="editorial-pill">4K · 30FPS</span>
          </div>
          <div class="visual-stage"></div>
          <div class="editorial-footer">
            <span>SCENE ${String(sIdx + 1).padStart(2, '0')} / ${String(SCENES_DATA.scenes.length).padStart(2, '0')}</span>
            <span>AUTHORIZED SECURITY BRIEFING</span>
          </div>
        </main>
      `;

      const stage = win.querySelector('.visual-stage');
      const layerRefs = [];
      for (const layer of scene.layers) {
        const processedSrc = PROCESSED_CACHE.get(`${layer.src}|${layer.keyMode}`);
        const img = document.createElement('img');
        img.src = processedSrc;
        img.draggable = false;

        if (layer.category === 'BACKGROUND PLATE') {
          img.className = 'layer-bg';
          img.style.zIndex = String(layer.zIndex);
          stage.appendChild(img);
        } else if (layer.category === 'ATMOSPHERIC ASSET') {
          img.className = 'layer-atmo';
          img.style.zIndex = String(layer.zIndex);
          stage.appendChild(img);
        } else {
          img.className = 'layer-node';
          img.style.zIndex = String(layer.zIndex);
          img.style.width = '780px';
          img.style.height = '780px';
          img.style.marginLeft = '-390px';
          img.style.marginTop = '-390px';
          img.style.transformOrigin = layer.anchor || '50% 50%';
          img.style.filter = 'drop-shadow(0 20px 40px rgba(0,0,0,0.45))';
          stage.appendChild(img);
        }
        layerRefs.push({ el: img, cfg: layer });
      }

      rig.appendChild(win);
      root.appendChild(container);
      SCENE_REFS.set(scene.id, { container, rig, win, layers: layerRefs, index: sIdx });

      const beatEls = [];
      for (const beat of (scene.subBeats || [])) {
        const pos = POS_COORDS[beat.pos] || POS_COORDS.top_right;
        const card = document.createElement('div');
        card.className = 'beat-card';
        card.style.display = 'none';
        Object.assign(card.style, pos);

        const iconBody = SVG_ICONS[beat.icon] || SVG_ICONS.shield;
        card.innerHTML = `
          <div class="beat-icon-box">
            <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${iconBody}</svg>
          </div>
          <span class="beat-label">${beat.label}</span>
        `;
        beatsLayer.appendChild(card);
        beatEls.push({ el: card, beat });
      }
      BEAT_REFS.set(scene.id, beatEls);
    });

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

    // Alternating 3D isometric editorial camera angle per scene (like Scene 2 <-> Scene 3)
    const dir = ref.index % 2 === 0 ? 1 : -1;
    const rotY = lerp(-7 * dir, 7 * dir, eased) + Math.sin(localT * 0.7) * 1.2;
    const rotX = lerp(8, 5, eased) + Math.cos(localT * 0.5) * 0.8;
    const camScale = lerp(0.96, 1.02, eased) + Math.sin(localT * 0.9) * 0.006;

    ref.rig.style.transform = `scale(${camScale.toFixed(4)}) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;

    for (const { el, cfg } of ref.layers) {
      if (cfg.category === 'BACKGROUND PLATE') {
        const bgX = Math.sin(localT * 0.4) * 16;
        const bgY = Math.cos(localT * 0.35) * 10;
        el.style.transform = `translate3d(${bgX.toFixed(1)}px, ${bgY.toFixed(1)}px, 0px) scale(1.06)`;
        continue;
      }
      if (cfg.category === 'ATMOSPHERIC ASSET') {
        const py = -(localT * 18) % 120;
        el.style.opacity = String(0.75 + Math.sin(localT * 1.6) * 0.15);
        el.style.transform = `translate3d(0px, ${py.toFixed(1)}px, 0px) scale(1.06)`;
        continue;
      }

      const entP = easeOutBack(clamp(localT / 0.48));
      const floatY = Math.sin(localT * 1.45 + cfg.x * 0.01) * 12;
      const breath = 1 + Math.sin(localT * 1.9) * 0.018;
      const px = cfg.x * 0.65;
      const py = cfg.y * 0.65 + floatY;
      const sc = (cfg.scale ?? 0.7) * lerp(0.86, 1.0, entP) * breath;
      const flip = cfg.flipX ? -1 : 1;

      el.style.opacity = String(clamp(easeOutCubic(clamp(localT / 0.3))));
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0px) scale(${(sc * flip).toFixed(4)}, ${sc.toFixed(4)})`;
    }

    // Animate 3D floating popout beat cards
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
        const yFloat = Math.sin(dt * 1.8 + i) * 6;
        const sc = lerp(0.88, isCurrent ? 1.04 : 0.96, enterP);
        el.style.opacity = String(clamp((isCurrent ? 1.0 : 0.82) * sceneOpacity * clamp(dt / 0.2)));
        el.style.transform = `translate3d(0, ${(lerp(28, 0, clamp(dt / 0.3)) + yFloat).toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
      }
    }
  }

  window.setFrame = function setFrame(timeSeconds) {
    if (!SCENES_DATA) return;
    const t = clamp(timeSeconds, 0, SCENES_DATA.duration);

    const pct = clamp(t / SCENES_DATA.duration) * 100;
    const bar = document.getElementById('video-progress-bar');
    if (bar) bar.style.width = `${pct.toFixed(2)}%`;

    let activeScene = null;
    for (const scene of SCENES_DATA.scenes) {
      const ref = SCENE_REFS.get(scene.id);
      const isVisible = t >= scene.start && t <= scene.renderEnd;
      if (isVisible) {
        applySceneAtTime(scene, t);
        activeScene = scene;
      } else {
        if (ref) { ref.container.style.visibility = 'hidden'; ref.container.style.opacity = '0'; }
        const beatList = BEAT_REFS.get(scene.id) || [];
        for (const b of beatList) b.el.style.display = 'none';
      }
    }

    const labelEl = document.getElementById('corner-scene-label');
    if (labelEl && activeScene) {
      const num = activeScene.id.replace('scene_', '');
      labelEl.textContent = `${num} / ${activeScene.badge || 'BRIEFING'}`;
    }

    const capEl = document.getElementById('caption-text');
    let currentSub = null;
    for (let i = 0; i < SUBTITLES_DATA.length; i++) {
      const s = SUBTITLES_DATA[i];
      if (t >= s.start && t <= s.end) { currentSub = s; break; }
    }
    if (currentSub) {
      capEl.textContent = currentSub.text;
      const fadeIn = clamp((t - currentSub.start) / 0.14);
      const fadeOut = clamp((currentSub.end - t) / 0.14);
      capEl.style.opacity = String(Math.min(fadeIn, fadeOut));
      capEl.style.transform = `translate3d(0, ${((1 - fadeIn) * 12).toFixed(1)}px, 0)`;
    } else {
      capEl.style.opacity = '0';
    }
  };

  initTimeline().catch((err) => {
    console.error('Timeline init failed:', err);
    window.__INIT_ERROR__ = String(err);
  });
})();