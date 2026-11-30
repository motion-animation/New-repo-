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
  const chunkId = process.env.CHUNK_ID || '01';
  const chunkStart = parseFloat(process.env.CHUNK_START || '0');
  const chunkEnd = parseFloat(process.env.CHUNK_END || '30.5');
  const fps = parseInt(process.env.FPS || '30', 10);

  const projectRoot = path.resolve(__dirname, '..');
  const publicDir = path.join(projectRoot, 'public');
  const outDir = path.join(projectRoot, 'frames', `chunk_${chunkId}`);
  fs.mkdirSync(outDir, { recursive: true });

  const startFrame = Math.round(chunkStart * fps);
  const endFrame = Math.round(chunkEnd * fps);
  const totalFrames = endFrame - startFrame;

  console.log(`[chunk-${chunkId}] Rendering frames ${startFrame}..${endFrame - 1} (${totalFrames} frames, ${chunkStart}s -> ${chunkEnd}s @ ${fps}fps)`);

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
    await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'networkidle0', timeout: 120000 });

    await page.waitForFunction(() => window.__READY__ === true || window.__INIT_ERROR__, { timeout: 120000 });
    const initErr = await page.evaluate(() => window.__INIT_ERROR__);
    if (initErr) throw new Error(`Timeline initialization failed: ${initErr}`);

    for (let i = 0; i < totalFrames; i++) {
      const globalFrame = startFrame + i;
      const t = globalFrame / fps;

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
        quality: 95,
      });

      if ((i + 1) % 150 === 0 || i + 1 === totalFrames) {
        console.log(`[chunk-${chunkId}] Captured ${i + 1}/${totalFrames} frames (t=${t.toFixed(2)}s)`);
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
