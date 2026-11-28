import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SCENE_HTML = path.join(__dirname, 'scene.html');
const AUDIO_WAV = path.join(__dirname, 'soundtrack.wav');
const OUTPUT_MP4 = path.join(__dirname, 'tiershield-x-launch.mp4');
const PREVIEW_DIR = path.join(__dirname, 'previews');

const FPS = 30;
const DURATION = 24;
const TOTAL_FRAMES = FPS * DURATION; // 720 frames
const PORT = 9229;

const PREVIEW_SECONDS = [2.6, 5.8, 11.2, 16.4, 20.0, 22.8];
const PREVIEW_FRAMES = new Set(PREVIEW_SECONDS.map(s => Math.round(s * FPS)));

if (!fs.existsSync(PREVIEW_DIR)) {
  fs.mkdirSync(PREVIEW_DIR, { recursive: true });
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve);
      this.ws.addEventListener('error', reject);
    });
    this.ws.addEventListener('message', ev => {
      const msg = JSON.parse(ev.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() {
    this.ws.close();
  }
}

async function waitForTarget(port, retries = 40) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const targets = await res.json();
        const page = targets.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {
      // retry
    }
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error('Timed out waiting for Chrome DevTools target.');
}

async function main() {
  const userDataDir = path.join(__dirname, '.chrome-profile');
  fs.rmSync(userDataDir, { recursive: true, force: true });

  console.log('Launching headless Chrome...');
  const chrome = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1920,1080',
      '--force-device-scale-factor=1',
      '--hide-scrollbars',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--allow-file-access-from-files',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let cdp;
  let ffmpeg;
  try {
    const wsUrl = await waitForTarget(PORT);
    cdp = new CDPClient(wsUrl);

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const sceneUrl = pathToFileURL(SCENE_HTML).href;
    console.log('Loading scene:', sceneUrl);
    await cdp.send('Page.navigate', { url: sceneUrl });

    // Wait for page + fonts + images
    await new Promise(r => setTimeout(r, 900));
    await cdp.send('Runtime.evaluate', {
      expression: 'document.fonts ? document.fonts.ready.then(() => true) : true',
      awaitPromise: true,
    });

    console.log(`Starting FFmpeg encode (${TOTAL_FRAMES} frames @ ${FPS}fps -> ${OUTPUT_MP4})...`);
    ffmpeg = spawn(
      'ffmpeg',
      [
        '-y',
        '-f', 'image2pipe',
        '-vcodec', 'mjpeg',
        '-framerate', String(FPS),
        '-i', '-',
        '-i', AUDIO_WAV,
        '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p',
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-crf', '17',
        '-pix_fmt', 'yuv420p',
        '-colorspace', 'bt709',
        '-color_primaries', 'bt709',
        '-color_trc', 'bt709',
        '-color_range', 'tv',
        '-r', String(FPS),
        '-c:a', 'aac',
        '-b:a', '192k',
        '-movflags', '+faststart',
        '-shortest',
        OUTPUT_MP4,
      ],
      { stdio: ['pipe', 'inherit', 'pipe'] }
    );

    let ffmpegStderr = '';
    ffmpeg.stderr.on('data', chunk => {
      ffmpegStderr += chunk.toString();
    });

    const ffmpegDone = new Promise((resolve, reject) => {
      ffmpeg.on('close', code => {
        if (code === 0) resolve();
        else reject(new Error(`FFmpeg exited with code ${code}\n${ffmpegStderr.slice(-1500)}`));
      });
      ffmpeg.on('error', reject);
    });

    const tStart = Date.now();
    for (let f = 0; f < TOTAL_FRAMES; f++) {
      const tSec = f / FPS;
      await cdp.send('Runtime.evaluate', {
        expression: `window.renderFrame(${tSec.toFixed(6)})`,
      });

      const { data } = await cdp.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 95,
        fromSurface: true,
      });

      const buf = Buffer.from(data, 'base64');

      if (PREVIEW_FRAMES.has(f)) {
        const previewPath = path.join(PREVIEW_DIR, `preview_${tSec.toFixed(1)}s.jpg`);
        fs.writeFileSync(previewPath, buf);
      }

      if (!ffmpeg.stdin.write(buf)) {
        await new Promise(resolve => ffmpeg.stdin.once('drain', resolve));
      }

      if ((f + 1) % 120 === 0 || f === TOTAL_FRAMES - 1) {
        const elapsed = ((Date.now() - tStart) / 1000).toFixed(1);
        console.log(`Rendered frame ${f + 1}/${TOTAL_FRAMES} (${elapsed}s elapsed)`);
      }
    }

    ffmpeg.stdin.end();
    await ffmpegDone;

    const sizeMb = (fs.statSync(OUTPUT_MP4).size / (1024 * 1024)).toFixed(2);
    console.log(`SUCCESS: ${OUTPUT_MP4} (${sizeMb} MB)`);
  } finally {
    if (cdp) cdp.close();
    chrome.kill();
    setTimeout(() => fs.rmSync(userDataDir, { recursive: true, force: true }), 400);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
