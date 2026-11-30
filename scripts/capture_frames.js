'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('puppeteer');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.srt': 'text/plain; charset=utf-8',
};

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const relPath = cleanUrl === '/' ? '/index.html' : cleanUrl;
      const fullPath = path.join(rootDir, decodeURIComponent(relPath));
      if (!fullPath.startsWith(rootDir) || !fs.existsSync(fullPath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function main() {
  const chunkId = String(process.env.CHUNK_ID || '01').padStart(2, '0');
  const sceneStart = parseInt(process.env.SCENE_START || '1', 10);
  const sceneEnd = parseInt(process.env.SCENE_END || '5', 10);
  const fps = parseInt(process.env.FPS || '30', 10);
  const totalDur = 609.1;
  const step = totalDur / 100;

  const chunkStart = (sceneStart - 1) * step;
  const chunkEnd = sceneEnd === 100 ? totalDur : sceneEnd * step;

  const projectRoot = path.resolve(__dirname, '..');
  const publicDir = path.join(projectRoot, 'public');
  const outDir = path.join(projectRoot, 'frames', `chunk_${chunkId}`);
  fs.mkdirSync(outDir, { recursive: true });

  const startFrame = Math.round(chunkStart * fps);
  const endFrame = Math.round(chunkEnd * fps);
  const totalFrames = endFrame - startFrame;

  console.log(`[chunk-${chunkId}] Rendering scenes ${sceneStart}..${sceneEnd} (${totalFrames} frames, ${chunkStart.toFixed(2)}s -> ${chunkEnd.toFixed(2)}s @ ${fps}fps)`);

  const { server, port } = await startStaticServer(publicDir);
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--hide-scrollbars',
      '--window-size=3840,2160',
    ],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 3840, height: 2160, deviceScaleFactor: 1 });

    let loadedSceneIdx = -1;
    for (let i = 0; i < totalFrames; i++) {
      const globalFrame = startFrame + i;
      const t = globalFrame / fps;
      const sIdx = Math.min(100, Math.max(1, Math.floor(t / step) + 1));

      if (sIdx !== loadedSceneIdx) {
        const sid = String(sIdx).padStart(3, '0');
        await page.goto(`http://127.0.0.1:${port}/scenes/scene_${sid}.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await page.waitForFunction(() => window.__READY__ === true, { timeout: 30000 });
        loadedSceneIdx = sIdx;
      }

      await page.evaluate((timeSec) => {
        return new Promise((resolve) => {
          window.setFrame(timeSec);
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        });
      }, t);

      const frameName = `frame_${String(i).padStart(6, '0')}.jpg`;
      await page.screenshot({
        path: path.join(outDir, frameName),
        type: 'jpeg',
        quality: 92,
      });

      if ((i + 1) % 150 === 0 || i + 1 === totalFrames) {
        console.log(`[chunk-${chunkId}] Captured ${i + 1}/${totalFrames} frames (scene_${String(sIdx).padStart(3, '0')}, t=${t.toFixed(2)}s)`);
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
