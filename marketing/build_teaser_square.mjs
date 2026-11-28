import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const logoDir = path.resolve(__dirname, '../app/src/assets/logo');

const iconBase64 = fs.readFileSync(path.join(logoDir, 'logo-icon-dark.png')).toString('base64');
const fullBase64 = fs.readFileSync(path.join(logoDir, 'logo-full-dark.png')).toString('base64');

const iconSrc = `data:image/png;base64,${iconBase64}`;
const fullSrc = `data:image/png;base64,${fullBase64}`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, initial-scale=1.0" />
<title>TierShield — Day-1 X Teaser (1080x1080 Square)</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..700;1,8..60,400..700&display=swap" rel="stylesheet">
<style>
:root {
  --bg-void: #12181E;
  --text-primary: #F4ECE1;
  --text-secondary: #B9C3CC;
  --text-muted: #7C8894;
  --copper: #D4865C;
  --gold: #E6B86A;
  --green: #3D845B;
  --green-bright: #9CC7AC;
  --border-copper: rgba(212, 134, 92, 0.45);
  --font-display: 'Source Serif 4', Georgia, serif;
  --font-sans: 'IBM Plex Sans', 'Segoe UI', sans-serif;
  --font-mono: 'IBM Plex Mono', Consolas, monospace;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

html, body {
  width: 1080px;
  height: 1080px;
  overflow: hidden;
  background: var(--bg-void);
  color: var(--text-primary);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
}

#stage {
  position: relative;
  width: 1080px;
  height: 1080px;
  overflow: hidden;
  background: radial-gradient(circle at 50% 48%, #1E2730 0%, #131920 68%, #0E1318 100%);
}

#grid {
  position: absolute;
  inset: -140px;
  background-image:
    linear-gradient(to right, rgba(244, 236, 225, 0.038) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(244, 236, 225, 0.038) 1px, transparent 1px);
  background-size: 64px 64px;
  pointer-events: none;
}

#glow {
  position: absolute;
  width: 760px;
  height: 760px;
  left: 160px;
  top: 160px;
  background: radial-gradient(circle, rgba(212, 134, 92, 0.22) 0%, rgba(230, 184, 106, 0.08) 38%, rgba(18, 24, 30, 0) 72%);
  filter: blur(36px);
  pointer-events: none;
}

.cm {
  position: absolute;
  width: 20px;
  height: 20px;
  opacity: 0.28;
  pointer-events: none;
}
.cm-tl { top: 40px; left: 40px; border-top: 1px solid var(--text-primary); border-left: 1px solid var(--text-primary); }
.cm-tr { top: 40px; right: 40px; border-top: 1px solid var(--text-primary); border-right: 1px solid var(--text-primary); }
.cm-bl { bottom: 40px; left: 40px; border-bottom: 1px solid var(--text-primary); border-left: 1px solid var(--text-primary); }
.cm-br { bottom: 40px; right: 40px; border-bottom: 1px solid var(--text-primary); border-right: 1px solid var(--text-primary); }

#flash-line {
  position: absolute;
  left: 0;
  right: 0;
  top: 540px;
  height: 1px;
  background: linear-gradient(90deg, transparent 5%, var(--copper) 50%, transparent 95%);
  opacity: 0;
  pointer-events: none;
  z-index: 40;
}

.scene {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0 72px;
  opacity: 0;
  pointer-events: none;
}

.mono {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

/* ==================== S1: TENSION HOOK ==================== */
#s1-text {
  font-family: var(--font-display);
  font-size: 80px;
  font-weight: 500;
  line-height: 1.1;
  letter-spacing: -0.025em;
  text-align: center;
  color: var(--text-primary);
}
#s1-line1 {
  font-style: italic;
  color: var(--text-secondary);
  font-weight: 400;
}
#s1-line2 {
  font-weight: 600;
  color: var(--text-primary);
  margin-top: 8px;
}

/* ==================== S2: 3-BEAT RHYTHM ==================== */
.beat-wrap {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  opacity: 0;
}

.beat-num {
  font-family: var(--font-mono);
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.28em;
  color: var(--copper);
  margin-bottom: 18px;
}

.beat-word {
  font-family: var(--font-display);
  font-size: 132px;
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1;
  color: var(--text-primary);
}

.beat-word.italic-copper {
  font-style: italic;
  color: var(--copper);
}

/* ==================== S3: MACRO VAULT GLIMPSE (SQUARE-FITTED) ==================== */
#s3-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 50% 50%, rgba(18, 24, 30, 0) 38%, rgba(14, 19, 24, 0.88) 98%);
  pointer-events: none;
  z-index: 15;
}

#s3-macro {
  width: 840px;
  background: rgba(34, 44, 54, 0.94);
  border: 1px solid var(--border-copper);
  border-radius: 3px;
  padding: 46px 48px;
  box-shadow: 0 36px 100px rgba(0, 0, 0, 0.72);
  position: relative;
  overflow: hidden;
}

#s3-scanline {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 140px;
  background: linear-gradient(90deg, transparent, rgba(230, 184, 106, 0.15), transparent);
  pointer-events: none;
}

.macro-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-family: var(--font-mono);
  font-size: 14px;
  letter-spacing: 0.14em;
  color: var(--text-muted);
  margin-bottom: 32px;
}

.macro-pill {
  padding: 6px 13px;
  border-radius: 2px;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.macro-bar-track {
  width: 100%;
  height: 32px;
  background: #161E26;
  border: 1px solid rgba(244, 236, 225, 0.16);
  display: flex;
  overflow: hidden;
  border-radius: 2px;
  margin-bottom: 34px;
}

.macro-bottom {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
}

#s3-amount {
  font-family: var(--font-mono);
  font-size: 50px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  white-space: nowrap;
}

#s3-meta {
  font-family: var(--font-mono);
  font-size: 15px;
  color: var(--green-bright);
  letter-spacing: 0.08em;
  text-align: right;
  white-space: nowrap;
}

/* ==================== S4: IGNITION + CLIFFHANGER ==================== */
#s4-frame {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

#s4-emblem-box {
  position: absolute;
  width: 210px;
  height: 210px;
  border: 1px solid var(--border-copper);
  border-radius: 2px;
  top: 20px;
}

#s4-icon-only {
  width: 156px;
  height: 156px;
  object-fit: contain;
  position: absolute;
  top: 47px;
  filter: drop-shadow(0 20px 50px rgba(212, 134, 92, 0.35));
}

#s4-full-logo {
  height: 180px;
  object-fit: contain;
  margin-bottom: 34px;
  filter: drop-shadow(0 24px 60px rgba(0, 0, 0, 0.55));
}

#s4-line {
  font-family: var(--font-display);
  font-size: 46px;
  font-weight: 400;
  font-style: italic;
  line-height: 1.18;
  letter-spacing: -0.015em;
  color: var(--text-secondary);
  margin-bottom: 42px;
  text-align: center;
}

#s4-line strong {
  font-style: normal;
  font-weight: 600;
  color: var(--text-primary);
}

#s4-pill {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  padding: 15px 32px;
  border: 1px solid var(--border-copper);
  background: rgba(34, 44, 54, 0.85);
  border-radius: 2px;
  font-family: var(--font-mono);
  font-size: 17px;
  font-weight: 600;
  letter-spacing: 0.2em;
  color: var(--gold);
}

#s4-dot {
  width: 9px;
  height: 9px;
  background: var(--copper);
  display: inline-block;
}
</style>
</head>
<body>
<div id="stage">
  <div id="grid"></div>
  <div id="glow"></div>
  <div class="cm cm-tl"></div>
  <div class="cm cm-tr"></div>
  <div class="cm cm-bl"></div>
  <div class="cm cm-br"></div>
  <div id="flash-line"></div>

  <!-- SCENE 1 -->
  <section id="scene-1" class="scene">
    <div id="s1-text">
      <div id="s1-line1">Trust was never</div>
      <div id="s1-line2">a payment method.</div>
    </div>
  </section>

  <!-- SCENE 2 -->
  <section id="scene-2" class="scene">
    <div class="beat-wrap" id="beat-0">
      <div class="beat-num">01 / VAULT</div>
      <div class="beat-word">Lock.</div>
    </div>
    <div class="beat-wrap" id="beat-1">
      <div class="beat-num">02 / TIER</div>
      <div class="beat-word">Deliver.</div>
    </div>
    <div class="beat-wrap" id="beat-2">
      <div class="beat-num">03 / SOLANA</div>
      <div class="beat-word italic-copper">Settle.</div>
    </div>
  </section>

  <!-- SCENE 3 -->
  <section id="scene-3" class="scene">
    <div id="s3-macro">
      <div id="s3-scanline"></div>
      <div class="macro-top">
        <span>PDA VAULT · NON-CUSTODIAL</span>
        <span class="macro-pill" id="s3-status" style="background:rgba(212,134,92,0.16); color:var(--copper); border:1px solid var(--border-copper);">■ LOCKED</span>
      </div>
      <div class="macro-bar-track">
        <div id="s3-bar-green" style="width:22%; height:100%; background:var(--green);"></div>
        <div id="s3-bar-gold" style="width:45%; height:100%; background:#D49A3A;"></div>
        <div id="s3-bar-copper" style="width:33%; height:100%; background:var(--copper);"></div>
      </div>
      <div class="macro-bottom">
        <div>
          <div class="mono" style="font-size:12px; letter-spacing:0.15em; color:var(--text-muted); margin-bottom:6px;">STABLECOIN SETTLEMENT</div>
          <div id="s3-amount">1,500.00 <span style="font-size:24px; color:var(--copper);">USDC</span></div>
        </div>
        <div id="s3-meta">
          <div id="s3-meta-line1" style="opacity:0;">✓ RELEASED ON-CHAIN</div>
          <div id="s3-meta-line2" style="color:var(--text-muted); font-size:13px; margin-top:6px;">SOLANA FINALITY · 0.4s</div>
        </div>
      </div>
    </div>
    <div id="s3-vignette"></div>
  </section>

  <!-- SCENE 4 -->
  <section id="scene-4" class="scene">
    <div id="s4-frame">
      <div id="s4-emblem-box"></div>
      <img id="s4-icon-only" src="${iconSrc}" alt="TierShield Icon" />
      <img id="s4-full-logo" src="${fullSrc}" alt="TierShield" />
      <div id="s4-line">The new standard for<br/><strong>on-chain escrow.</strong></div>
      <div id="s4-pill">
        <span id="s4-dot"></span>
        <span>SOLANA · COMING SOON</span>
      </div>
    </div>
  </section>
</div>

<script>
const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const prog = (t, a, b) => clamp((t - a) / (b - a));
const easeOutExpo = x => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeOutCubic = x => 1 - Math.pow(1 - x, 3);
const easeInOutCubic = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a, b, p) => a + (b - a) * p;
const fmtMoney = n => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const el = id => document.getElementById(id);

window.renderFrame = function renderFrame(t) {
  el('grid').style.transform = \`translate(\${-t * 16}px, \${-t * 10}px)\`;

  const glowBoost = t >= 8.2 ? lerp(0.5, 1.25, easeOutExpo(prog(t, 8.2, 9.8))) : 0.65 + Math.sin(t * 1.4) * 0.15;
  el('glow').style.opacity = clamp(glowBoost, 0.25, 1);
  el('glow').style.transform = \`scale(\${lerp(0.92, 1.15, glowBoost)})\`;

  const cuts = [2.7, 3.5, 4.3, 5.2, 8.25];
  let flash = 0;
  for (const c of cuts) {
    const d = Math.abs(t - c);
    if (d < 0.12) flash = Math.max(flash, (1 - d / 0.12) * 0.75);
  }
  el('flash-line').style.opacity = flash;

  // SCENE 1
  const s1In = easeOutCubic(prog(t, 0.15, 0.85));
  const s1Out = 1 - prog(t, 2.45, 2.72);
  const s1Op = t <= 2.75 ? Math.min(s1In, s1Out) : 0;
  el('scene-1').style.opacity = s1Op;
  if (s1Op > 0) {
    const p1 = easeOutExpo(prog(t, 0.18, 0.95));
    const p2 = easeOutExpo(prog(t, 0.68, 1.45));
    el('s1-line1').style.opacity = p1;
    el('s1-line1').style.transform = \`translateY(\${lerp(28, 0, p1)}px)\`;
    el('s1-line2').style.opacity = p2;
    el('s1-line2').style.transform = \`translateY(\${lerp(34, 0, p2)}px) scale(\${lerp(0.97, 1.02, prog(t, 0.7, 2.7))})\`;
  }

  // SCENE 2
  const s2Active = t >= 2.68 && t <= 5.25;
  el('scene-2').style.opacity = s2Active ? 1 : 0;
  const beats = [
    { id: 'beat-0', a: 2.70, b: 3.50 },
    { id: 'beat-1', a: 3.50, b: 4.30 },
    { id: 'beat-2', a: 4.30, b: 5.22 },
  ];
  for (const bt of beats) {
    const node = el(bt.id);
    if (t >= bt.a && t < bt.b) {
      const pIn = easeOutExpo(prog(t, bt.a, bt.a + 0.24));
      const pOut = 1 - prog(t, bt.b - 0.12, bt.b);
      node.style.opacity = Math.min(pIn, pOut);
      node.style.transform = \`scale(\${lerp(0.91, 1.03, prog(t, bt.a, bt.b))})\`;
    } else {
      node.style.opacity = 0;
    }
  }

  // SCENE 3
  const s3In = easeOutCubic(prog(t, 5.2, 5.55));
  const s3Out = 1 - prog(t, 7.82, 8.08);
  const s3Op = t >= 5.18 && t <= 8.12 ? Math.min(s3In, s3Out) : 0;
  el('scene-3').style.opacity = s3Op;
  if (s3Op > 0) {
    const zoom = lerp(1.0, 1.07, prog(t, 5.2, 8.05));
    const tilt = lerp(-1.0, 0.5, prog(t, 5.2, 8.05));
    el('s3-macro').style.transform = \`scale(\${zoom}) translateY(\${lerp(16, -8, prog(t, 5.2, 8.05))}px) rotate(\${tilt}deg)\`;
    el('s3-scanline').style.left = \`\${lerp(-180, 980, prog(t, 5.3, 7.6))}px\`;

    const snap = easeInOutCubic(prog(t, 6.55, 7.25));
    el('s3-bar-green').style.width = \`\${lerp(22, 67, snap)}%\`;
    el('s3-bar-gold').style.width = \`\${lerp(45, 0, snap)}%\`;
    el('s3-bar-copper').style.width = '33%';

    const val = lerp(1500, 4000, snap);
    el('s3-amount').innerHTML = \`\${fmtMoney(val)} <span style="font-size:24px; color:var(--copper);">USDC</span>\`;

    const released = t >= 6.62;
    const st = el('s3-status');
    st.textContent = released ? '■ SETTLED' : '■ LOCKED';
    st.style.color = released ? '#9CC7AC' : '#D4865C';
    st.style.background = released ? 'rgba(61,132,91,0.22)' : 'rgba(212,134,92,0.16)';
    st.style.borderColor = released ? 'rgba(156,199,172,0.5)' : 'rgba(212,134,92,0.45)';

    const m1 = easeOutExpo(prog(t, 6.68, 7.15));
    el('s3-meta-line1').style.opacity = m1;
    el('s3-meta-line1').style.transform = \`translateY(\${lerp(10, 0, m1)}px)\`;
  }

  // SCENE 4
  const s4Op = t >= 8.22 ? easeOutCubic(prog(t, 8.25, 8.65)) : 0;
  el('scene-4').style.opacity = s4Op;
  if (s4Op > 0) {
    const iconIn = easeOutExpo(prog(t, 8.25, 8.95));
    const iconOut = 1 - easeInOutCubic(prog(t, 9.65, 10.15));
    el('s4-icon-only').style.opacity = iconIn * iconOut;
    el('s4-icon-only').style.transform = \`scale(\${lerp(0.75, 1.04, iconIn)})\`;

    el('s4-emblem-box').style.opacity = iconIn * iconOut * 0.75;
    el('s4-emblem-box').style.transform = \`scale(\${lerp(1.18, 1.0, iconIn)}) rotate(\${lerp(12, 0, iconIn)}deg)\`;

    const logoP = easeOutExpo(prog(t, 9.95, 10.75));
    el('s4-full-logo').style.opacity = logoP;
    el('s4-full-logo').style.transform = \`scale(\${lerp(0.92, 1.0, logoP)}) translateY(\${lerp(16, 0, logoP)}px)\`;

    const lineP = easeOutCubic(prog(t, 10.45, 11.15));
    el('s4-line').style.opacity = lineP;
    el('s4-line').style.transform = \`translateY(\${lerp(20, 0, lineP)}px)\`;

    const pillP = easeOutCubic(prog(t, 10.95, 11.55));
    el('s4-pill').style.opacity = pillP;
    el('s4-pill').style.transform = \`translateY(\${lerp(16, 0, pillP)}px)\`;
    el('s4-dot').style.opacity = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin((t - 10.95) * 6.5));
  }
};

window.renderFrame(0);
</script>
</body>
</html>`;

const outPath = path.join(__dirname, 'teaser-square.html');
fs.writeFileSync(outPath, html, 'utf8');
console.log('Generated teaser-square.html:', outPath, `(${(html.length / 1024).toFixed(1)} KB)`);
