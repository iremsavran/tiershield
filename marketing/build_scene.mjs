import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const logoDir = path.resolve(__dirname, '../app/src/assets/logo');

const iconBase64 = fs.readFileSync(path.join(logoDir, 'logo-icon-dark.png')).toString('base64');
const fullBase64 = fs.readFileSync(path.join(logoDir, 'logo-full-dark.png')).toString('base64');

const iconSrc = `data:image/png;base64,${iconBase64}`;
const fullSrc = `data:image/png;base64,${fullBase64}`;

// Optional locally cached Google Fonts CSS if fetched beforehand
let inlineFontsCss = '';
const localFontsCssPath = path.join(__dirname, 'fonts-inline.css');
if (fs.existsSync(localFontsCssPath)) {
  inlineFontsCss = fs.readFileSync(localFontsCssPath, 'utf8');
}

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1920, initial-scale=1.0" />
<title>TierShield — X Launch Video</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,500..800;1,8..60,500..700&display=swap" rel="stylesheet">
<style>
${inlineFontsCss}

:root {
  --bg-canvas: #182027;
  --bg-slate: #1D252D;
  --bg-surface: #242E38;
  --bg-receipt: #27323D;
  --bg-receipt-muted: #1E2730;
  --text-primary: #F4ECE1;
  --text-secondary: #C5CDD4;
  --text-muted: #8E9AA4;
  --accent-copper: #D4865C;
  --accent-copper-soft: rgba(212, 134, 92, 0.14);
  --accent-gold: #E6B86A;
  --accent-gold-soft: rgba(230, 184, 106, 0.16);
  --green-fill: #3D845B;
  --green-text: #9CC7AC;
  --green-soft: rgba(143, 188, 159, 0.16);
  --danger-text: #F07874;
  --danger-soft: rgba(240, 120, 116, 0.12);
  --border-subtle: rgba(244, 236, 225, 0.14);
  --border-copper: rgba(212, 134, 92, 0.42);
  --font-display: 'Source Serif 4', Georgia, 'Times New Roman', serif;
  --font-sans: 'IBM Plex Sans', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: 'IBM Plex Mono', Consolas, ui-monospace, monospace;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

html, body {
  width: 1920px;
  height: 1080px;
  overflow: hidden;
  background: var(--bg-canvas);
  color: var(--text-primary);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
}

#stage {
  position: relative;
  width: 1920px;
  height: 1080px;
  overflow: hidden;
  background: radial-gradient(ellipse 90% 80% at 50% 42%, #222C36 0%, #182027 72%, #131A20 100%);
}

#grid-layer {
  position: absolute;
  inset: -120px;
  background-image:
    linear-gradient(to right, rgba(244, 236, 225, 0.045) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(244, 236, 225, 0.045) 1px, transparent 1px);
  background-size: 64px 64px;
  pointer-events: none;
}

#ambient-glow {
  position: absolute;
  width: 1100px;
  height: 700px;
  left: 410px;
  top: 190px;
  background: radial-gradient(circle, rgba(212, 134, 92, 0.16) 0%, rgba(230, 184, 106, 0.06) 38%, rgba(29, 37, 45, 0) 72%);
  filter: blur(28px);
  pointer-events: none;
}

/* Subtle architectural corner brackets */
.corner-mark {
  position: absolute;
  width: 22px;
  height: 22px;
  pointer-events: none;
  opacity: 0.35;
}
.cm-tl { top: 36px; left: 42px; border-top: 1px solid var(--text-primary); border-left: 1px solid var(--text-primary); }
.cm-tr { top: 36px; right: 42px; border-top: 1px solid var(--text-primary); border-right: 1px solid var(--text-primary); }
.cm-bl { bottom: 36px; left: 42px; border-bottom: 1px solid var(--text-primary); border-left: 1px solid var(--text-primary); }
.cm-br { bottom: 36px; right: 42px; border-bottom: 1px solid var(--text-primary); border-right: 1px solid var(--text-primary); }

/* Subtle top/bottom telemetry bar */
#top-bar {
  position: absolute;
  top: 38px;
  left: 84px;
  right: 84px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-family: var(--font-mono);
  font-size: 13px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--text-muted);
  z-index: 40;
}

.live-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  background: var(--accent-copper);
  margin-right: 10px;
  vertical-align: middle;
}

#progress-track {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 4px;
  background: rgba(244, 236, 225, 0.08);
  z-index: 50;
}
#progress-fill {
  height: 100%;
  width: 0%;
  background: linear-gradient(90deg, var(--accent-copper), var(--accent-gold));
}

.scene {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  opacity: 0;
  pointer-events: none;
}

.mono {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.serif {
  font-family: var(--font-display);
  font-optical-sizing: auto;
}

/* ==================== SCENE 1: HOOK ==================== */
#s1-eyebrow {
  font-family: var(--font-mono);
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--danger-text);
  background: var(--danger-soft);
  border: 1px solid rgba(240, 120, 116, 0.36);
  padding: 9px 20px;
  border-radius: 2px;
  margin-bottom: 36px;
}

#s1-headline {
  font-family: var(--font-display);
  font-size: 104px;
  font-weight: 600;
  line-height: 1.06;
  letter-spacing: -0.025em;
  text-align: center;
  max-width: 1460px;
  color: var(--text-primary);
}

#s1-headline em {
  font-style: italic;
  color: var(--accent-copper);
}

#s1-risks {
  display: flex;
  gap: 18px;
  margin-top: 52px;
}

.risk-pill {
  position: relative;
  font-family: var(--font-mono);
  font-size: 17px;
  font-weight: 500;
  color: var(--text-secondary);
  background: rgba(36, 46, 56, 0.85);
  border: 1px solid var(--border-subtle);
  padding: 13px 24px;
  border-radius: 2px;
  overflow: hidden;
}

.risk-strike {
  position: absolute;
  left: 12px;
  right: 12px;
  top: 50%;
  height: 2px;
  background: var(--danger-text);
  transform-origin: left center;
  transform: scaleX(0);
}

/* ==================== SCENE 2: INTRODUCING TIERSHIELD ==================== */
#s2-logo-wrap {
  position: relative;
  width: 164px;
  height: 164px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 32px;
}

#s2-ring {
  position: absolute;
  inset: -14px;
  border: 1px solid var(--border-copper);
  border-radius: 2px;
}

#s2-logo {
  width: 136px;
  height: 136px;
  object-fit: contain;
  filter: drop-shadow(0 16px 32px rgba(0,0,0,0.45));
}

#s2-kicker {
  font-family: var(--font-mono);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.22em;
  color: var(--accent-gold);
  text-transform: uppercase;
  margin-bottom: 18px;
}

#s2-title {
  font-family: var(--font-display);
  font-size: 92px;
  font-weight: 600;
  letter-spacing: -0.025em;
  line-height: 1.05;
  text-align: center;
  color: var(--text-primary);
}

#s2-sub {
  font-size: 30px;
  font-weight: 400;
  color: var(--text-secondary);
  margin-top: 22px;
  text-align: center;
}

#s2-pillars {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  width: 1220px;
  margin-top: 54px;
  border: 1px solid var(--border-subtle);
  background: rgba(36, 46, 56, 0.85);
}

.s2-pillar {
  padding: 22px 28px;
  text-align: center;
  border-right: 1px solid var(--border-subtle);
}
.s2-pillar:last-child { border-right: none; }
.s2-pillar-top {
  font-family: var(--font-mono);
  font-size: 20px;
  font-weight: 700;
  color: var(--accent-copper);
  margin-bottom: 6px;
}
.s2-pillar-bot {
  font-size: 16px;
  color: var(--text-secondary);
}

/* ==================== SHARED APP FRAME (SCENES 3 & 4) ==================== */
.app-stage-header {
  position: absolute;
  top: 88px;
  left: 120px;
  right: 120px;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
}

.stage-step-tag {
  font-family: var(--font-mono);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: var(--accent-copper);
  text-transform: uppercase;
  margin-bottom: 8px;
}

.stage-step-title {
  font-family: var(--font-display);
  font-size: 46px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  line-height: 1.1;
}

.app-window {
  position: absolute;
  top: 206px;
  left: 120px;
  width: 1680px;
  height: 790px;
  background: var(--bg-slate);
  border: 1px solid rgba(244, 236, 225, 0.18);
  border-radius: 3px;
  box-shadow: 0 36px 90px rgba(0, 0, 0, 0.55);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.app-topbar {
  height: 68px;
  padding: 0 32px;
  background: rgba(29, 37, 45, 0.96);
  border-bottom: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.app-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}
.app-brand img { width: 34px; height: 34px; object-fit: contain; }
.app-brand-name { font-size: 19px; font-weight: 700; letter-spacing: -0.02em; }
.app-solana-pill {
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--accent-copper);
  border: 1px solid var(--border-copper);
  padding: 3px 8px;
  border-radius: 2px;
}

.app-user-cluster {
  display: flex;
  align-items: center;
  gap: 14px;
  font-family: var(--font-mono);
  font-size: 13px;
}

.app-chip {
  padding: 6px 13px;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 2px;
  color: var(--text-secondary);
}

.app-chip-role {
  color: var(--accent-gold);
  border-color: rgba(230, 184, 106, 0.35);
  background: var(--accent-gold-soft);
  font-weight: 600;
}

/* ==================== SCENE 3: CREATE ESCROW UI ==================== */
.s3-body {
  flex: 1;
  padding: 34px 40px;
  display: grid;
  grid-template-columns: 1.48fr 0.92fr;
  gap: 32px;
  align-items: stretch;
}

.s3-panel {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 2px;
  padding: 28px 30px;
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.s3-receipt {
  background: var(--bg-receipt);
  border: 1px solid var(--border-copper);
  border-radius: 2px;
  padding: 28px 30px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.field-label {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
  margin-bottom: 10px;
}

.currency-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.currency-btn {
  padding: 14px 18px;
  border-radius: 2px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-receipt-muted);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.currency-btn.active {
  border-color: var(--accent-copper);
  background: var(--accent-copper-soft);
}

.currency-code {
  font-family: var(--font-mono);
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
}
.currency-desc {
  font-size: 13px;
  color: var(--text-secondary);
}

.gas-note-strip {
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--text-secondary);
  background: var(--bg-receipt-muted);
  border-left: 3px solid var(--accent-gold);
  padding: 10px 14px;
}

.milestone-draft-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.milestone-draft-row {
  display: grid;
  grid-template-columns: 54px 1fr 210px;
  align-items: center;
  gap: 16px;
  padding: 16px 18px;
  background: var(--bg-receipt-muted);
  border: 1px solid var(--border-subtle);
  border-radius: 2px;
}

.m-idx {
  font-family: var(--font-mono);
  font-size: 15px;
  font-weight: 700;
  color: var(--accent-copper);
}

.m-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
}
.m-sub {
  font-size: 13px;
  color: var(--text-muted);
  margin-top: 2px;
}

.m-amt {
  font-family: var(--font-mono);
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
  text-align: right;
}

.receipt-line {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: 12px 0;
  border-bottom: 1px solid rgba(244, 236, 225, 0.1);
  font-size: 16px;
}

.primary-cta-btn {
  width: 100%;
  padding: 18px 22px;
  border-radius: 2px;
  background: var(--accent-copper);
  color: #F4ECE1;
  font-size: 18px;
  font-weight: 700;
  text-align: center;
  letter-spacing: 0.02em;
  border: 1px solid var(--accent-copper);
  position: relative;
  overflow: hidden;
}

.locked-toast {
  padding: 13px 16px;
  border-radius: 2px;
  background: var(--green-soft);
  border: 1px solid rgba(156, 199, 172, 0.45);
  color: var(--green-text);
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 600;
  text-align: center;
}

/* ==================== SCENE 4: ESCROW DETAIL & RELEASE ==================== */
.s4-body {
  flex: 1;
  padding: 30px 40px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.s4-top-grid {
  display: grid;
  grid-template-columns: 1.48fr 0.92fr;
  gap: 26px;
}

.vault-card {
  background: var(--bg-receipt);
  border: 1px solid var(--border-copper);
  border-radius: 2px;
  padding: 26px 30px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 22px;
}

.guardrails-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 2px;
  padding: 24px 26px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.guard-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  font-size: 14px;
  border-bottom: 1px solid rgba(244, 236, 225, 0.08);
}
.guard-row:last-of-type { border-bottom: none; }

.seg-bar-track {
  width: 100%;
  height: 20px;
  background: var(--bg-receipt-muted);
  border: 1px solid rgba(244, 236, 225, 0.16);
  display: flex;
  overflow: hidden;
  border-radius: 2px;
}

.seg-paid { background: var(--green-fill); height: 100%; }
.seg-pending { background: #D49A3A; height: 100%; }
.seg-locked { background: var(--accent-copper); height: 100%; }

.seg-legend {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  padding-top: 14px;
  border-top: 1px solid rgba(244, 236, 225, 0.12);
}

.s4-action-card {
  background: var(--bg-receipt);
  border: 1px solid var(--border-copper);
  border-radius: 2px;
  padding: 24px 30px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 700;
  padding: 6px 12px;
  border-radius: 2px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.pill-submitted {
  background: var(--accent-gold-soft);
  color: var(--accent-gold);
  border: 1px solid rgba(230, 184, 106, 0.42);
}

.pill-approved {
  background: var(--green-soft);
  color: var(--green-text);
  border: 1px solid rgba(156, 199, 172, 0.45);
}

.s4-tx-receipt {
  background: rgba(61, 132, 91, 0.16);
  border: 1px solid rgba(156, 199, 172, 0.45);
  border-radius: 2px;
  padding: 15px 22px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-family: var(--font-mono);
  font-size: 15px;
  color: var(--green-text);
}

/* Animated precision cursor */
.sim-cursor {
  position: absolute;
  width: 28px;
  height: 28px;
  z-index: 80;
  pointer-events: none;
  filter: drop-shadow(0 6px 12px rgba(0, 0, 0, 0.6));
}

.click-ripple {
  position: absolute;
  width: 72px;
  height: 72px;
  margin-left: -36px;
  margin-top: -36px;
  border: 2px solid var(--accent-gold);
  border-radius: 50%;
  pointer-events: none;
  z-index: 75;
  opacity: 0;
}

/* ==================== SCENE 5: PROOF STRIP ==================== */
#s5-kicker {
  font-family: var(--font-mono);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.2em;
  color: var(--accent-gold);
  text-transform: uppercase;
  margin-bottom: 22px;
}

#s5-title {
  font-family: var(--font-display);
  font-size: 68px;
  font-weight: 600;
  letter-spacing: -0.025em;
  margin-bottom: 54px;
  text-align: center;
}

#s5-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  width: 1520px;
  border: 1px solid var(--border-copper);
  background: var(--bg-receipt);
}

.s5-cell {
  padding: 48px 42px;
  border-right: 1px solid var(--border-subtle);
}
.s5-cell:last-child { border-right: none; }
.s5-num {
  font-family: var(--font-mono);
  font-size: 56px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 14px;
}
.s5-label {
  font-family: var(--font-display);
  font-size: 30px;
  font-weight: 600;
  color: var(--accent-copper);
  margin-bottom: 10px;
}
.s5-desc {
  font-size: 18px;
  color: var(--text-secondary);
  line-height: 1.5;
}

/* ==================== SCENE 6: OUTRO ==================== */
#s6-full-logo {
  height: 168px;
  object-fit: contain;
  margin-bottom: 34px;
  filter: drop-shadow(0 18px 40px rgba(0, 0, 0, 0.45));
}

#s6-tagline {
  font-family: var(--font-display);
  font-size: 54px;
  font-weight: 500;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  text-align: center;
  margin-bottom: 42px;
}

#s6-tagline em {
  font-style: italic;
  color: var(--accent-gold);
}

#s6-cta-bar {
  display: flex;
  align-items: center;
  gap: 26px;
  padding: 16px 34px;
  border: 1px solid var(--border-copper);
  background: rgba(39, 50, 61, 0.9);
  border-radius: 2px;
  font-family: var(--font-mono);
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: var(--text-primary);
}
.s6-sep { color: var(--accent-copper); }
</style>
</head>
<body>
<div id="stage">
  <div id="grid-layer"></div>
  <div id="ambient-glow"></div>
  <div class="corner-mark cm-tl"></div>
  <div class="corner-mark cm-tr"></div>
  <div class="corner-mark cm-bl"></div>
  <div class="corner-mark cm-br"></div>

  <div id="top-bar">
    <div><span class="live-dot"></span>TIERSHIELD PROTOCOL</div>
    <div id="top-bar-right">SOLANA · USDC &amp; EURC MILESTONE ESCROW</div>
  </div>

  <!-- SCENE 1: HOOK (0.0s - 4.2s) -->
  <section id="scene-1" class="scene">
    <div id="s1-eyebrow">THE PROBLEM WITH FREELANCE SETTLEMENT</div>
    <div id="s1-headline">
      <div id="s1-line1">Freelance work shouldn't run</div>
      <div id="s1-line2">on <em>blind trust.</em></div>
    </div>
    <div id="s1-risks">
      <div class="risk-pill" id="risk-0">Late Invoices<div class="risk-strike" id="strike-0"></div></div>
      <div class="risk-pill" id="risk-1">Ghosted Payouts<div class="risk-strike" id="strike-1"></div></div>
      <div class="risk-pill" id="risk-2">15% Platform Fees<div class="risk-strike" id="strike-2"></div></div>
      <div class="risk-pill" id="risk-3">Token Volatility<div class="risk-strike" id="strike-3"></div></div>
    </div>
  </section>

  <!-- SCENE 2: INTRODUCING TIERSHIELD (4.2s - 7.5s) -->
  <section id="scene-2" class="scene">
    <div id="s2-logo-wrap">
      <div id="s2-ring"></div>
      <img id="s2-logo" src="${iconSrc}" alt="TierShield" />
    </div>
    <div id="s2-kicker">INTRODUCING</div>
    <div id="s2-title">TierShield</div>
    <div id="s2-sub">Non-custodial milestone escrow on Solana — denominated in stablecoins.</div>
    <div id="s2-pillars">
      <div class="s2-pillar" id="s2-p0">
        <div class="s2-pillar-top">USDC &amp; EURC</div>
        <div class="s2-pillar-bot">Zero price swings on deal value</div>
      </div>
      <div class="s2-pillar" id="s2-p1">
        <div class="s2-pillar-top">PDA Smart Vault</div>
        <div class="s2-pillar-bot">Code-enforced milestone locks</div>
      </div>
      <div class="s2-pillar" id="s2-p2">
        <div class="s2-pillar-top">~0.00001 SOL Gas</div>
        <div class="s2-pillar-bot">Sub-second Solana finality</div>
      </div>
    </div>
  </section>

  <!-- SCENE 3: CREATE ESCROW UI SHOWCASE (7.5s - 12.2s) -->
  <section id="scene-3" class="scene">
    <div class="app-stage-header">
      <div>
        <div class="stage-step-tag">STEP 01 · LOCK BUDGET UPFRONT</div>
        <div class="stage-step-title">Fund milestones in USDC or EURC — locked in a Solana PDA vault.</div>
      </div>
      <div class="mono" style="font-size:15px; color:var(--accent-gold);">CLIENT WORKSPACE</div>
    </div>

    <div class="app-window" id="s3-window">
      <div class="app-topbar">
        <div class="app-brand">
          <img src="${iconSrc}" alt="TierShield" />
          <span class="app-brand-name">TierShield</span>
          <span class="app-solana-pill">SOLANA</span>
        </div>
        <div class="app-user-cluster">
          <span class="app-chip">Phantom · EKw9...daLc</span>
          <span class="app-chip app-chip-role">CLIENT · ALEX CARTER</span>
        </div>
      </div>

      <div class="s3-body">
        <div class="s3-panel">
          <div>
            <div class="field-label">SETTLEMENT CURRENCY</div>
            <div class="currency-row">
              <div class="currency-btn active">
                <div>
                  <div class="currency-code">USDC</div>
                  <div class="currency-desc">USD Coin · Default</div>
                </div>
                <span class="mono" style="font-size:12px; color:var(--accent-copper); font-weight:700;">SELECTED</span>
              </div>
              <div class="currency-btn">
                <div>
                  <div class="currency-code" style="color:var(--text-secondary);">EURC</div>
                  <div class="currency-desc">Euro Coin · Secondary</div>
                </div>
                <span class="mono" style="font-size:12px; color:var(--text-muted);">AVAILABLE</span>
              </div>
            </div>
          </div>

          <div class="gas-note-strip">
            Stablecoin pricing protects contract value from volatility. SOL is used strictly for network gas (~0.00001 SOL).
          </div>

          <div>
            <div class="field-label">MILESTONE SCHEDULE (3 TIERS)</div>
            <div class="milestone-draft-list">
              <div class="milestone-draft-row" id="s3-m0">
                <div class="m-idx">T-01</div>
                <div>
                  <div class="m-title">Protocol Architecture &amp; Vault Accounts</div>
                  <div class="m-sub">PDA vault seeds, signer checks &amp; account schema</div>
                </div>
                <div class="m-amt">1,500.00 <span style="color:var(--accent-copper);font-size:14px;">USDC</span></div>
              </div>
              <div class="milestone-draft-row" id="s3-m1">
                <div class="m-idx">T-02</div>
                <div>
                  <div class="m-title">Core Escrow Logic &amp; Payout Engine</div>
                  <div class="m-sub">Milestone state transitions &amp; direct vault transfers</div>
                </div>
                <div class="m-amt">2,500.00 <span style="color:var(--accent-copper);font-size:14px;">USDC</span></div>
              </div>
              <div class="milestone-draft-row" id="s3-m2">
                <div class="m-idx">T-03</div>
                <div>
                  <div class="m-title">Integration Tests &amp; Devnet Verification</div>
                  <div class="m-sub">End-to-end audit suite &amp; final deployment</div>
                </div>
                <div class="m-amt">2,000.00 <span style="color:var(--accent-copper);font-size:14px;">USDC</span></div>
              </div>
            </div>
          </div>
        </div>

        <div class="s3-receipt">
          <div>
            <div class="field-label" style="color:var(--accent-copper);">ESCROW SUMMARY RECEIPT</div>
            <div class="serif" style="font-size:28px; font-weight:600; margin-bottom:18px;">DeFi Analytics &amp; Vault Protocol</div>

            <div class="receipt-line">
              <span style="color:var(--text-secondary);">Assigned Freelancer</span>
              <span class="mono" style="font-weight:600;">Sara Lin · AazA...6UeC</span>
            </div>
            <div class="receipt-line">
              <span style="color:var(--text-secondary);">Currency</span>
              <span class="mono" style="font-weight:700; color:var(--accent-copper);">USDC</span>
            </div>
            <div class="receipt-line">
              <span style="color:var(--text-secondary);">Network Fee (Gas)</span>
              <span class="mono" style="color:var(--text-muted);">~0.00001 SOL</span>
            </div>
            <div class="receipt-line" style="border-bottom:none; padding-top:20px;">
              <span style="font-size:18px; font-weight:700;">Total Vault Lock</span>
              <span class="mono" id="s3-total" style="font-size:34px; font-weight:700; color:var(--accent-copper);">0.00 USDC</span>
            </div>
          </div>

          <div style="display:flex; flex-direction:column; gap:14px;">
            <div class="primary-cta-btn" id="s3-lock-btn">Lock 6,000.00 USDC in Vault</div>
            <div class="locked-toast" id="s3-locked-toast">✓ VAULT PDA LOCKED · SOLANA FINALITY 400ms</div>
          </div>
        </div>
      </div>
    </div>

    <div class="click-ripple" id="s3-ripple" style="left:1490px; top:852px;"></div>
    <svg class="sim-cursor" id="s3-cursor" viewBox="0 0 28 28" fill="none">
      <path d="M5 3L23 13.5L14.8 15.8L11.5 24.5L5 3Z" fill="#F4ECE1" stroke="#182027" stroke-width="2" stroke-linejoin="round"/>
    </svg>
  </section>

  <!-- SCENE 4: MILESTONE APPROVAL & INSTANT RELEASE (12.2s - 18.8s) -->
  <section id="scene-4" class="scene">
    <div class="app-stage-header">
      <div>
        <div class="stage-step-tag">STEP 02 · VERIFY &amp; SETTLE INSTANTLY</div>
        <div class="stage-step-title">Approve delivered milestones — funds release straight to wallet.</div>
      </div>
      <div class="mono" style="font-size:15px; color:var(--green-text);">LIVE VAULT SETTLEMENT</div>
    </div>

    <div class="app-window" id="s4-window">
      <div class="app-topbar">
        <div class="app-brand">
          <img src="${iconSrc}" alt="TierShield" />
          <span class="app-brand-name">TierShield</span>
          <span class="app-solana-pill">SOLANA</span>
        </div>
        <div class="app-user-cluster">
          <span class="app-chip">Escrow #2001</span>
          <span class="app-chip app-chip-role">CLIENT · ALEX CARTER</span>
        </div>
      </div>

      <div class="s4-body">
        <div class="s4-top-grid">
          <div class="vault-card">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:12px; border-bottom:1px solid rgba(244,236,225,0.12); margin-bottom:16px;">
                <div class="mono" style="font-size:13px; letter-spacing:0.12em; color:var(--text-muted);">
                  VAULT SUMMARY RECEIPT &nbsp;<span style="color:var(--accent-copper); font-weight:700;">ESCROW #2001</span>
                </div>
                <span class="status-pill" style="background:var(--accent-copper-soft); color:var(--accent-copper); border:1px solid var(--border-copper);">■ ACTIVE</span>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                <div class="serif" style="font-size:34px; font-weight:600; letter-spacing:-0.02em;">DeFi Analytics &amp; Vault Protocol</div>
                <div style="text-align:right;">
                  <div class="mono" style="font-size:11px; color:var(--text-muted); letter-spacing:0.1em;">TOTAL BUDGET</div>
                  <div class="mono" style="font-size:32px; font-weight:700;">6,000.00 <span style="font-size:16px; color:var(--accent-copper);">USDC</span></div>
                </div>
              </div>
            </div>

            <div>
              <div class="seg-bar-track">
                <div class="seg-paid" id="s4-seg-paid" style="width:25%;"></div>
                <div class="seg-pending" id="s4-seg-pending" style="width:41.66%;"></div>
                <div class="seg-locked" id="s4-seg-locked" style="width:33.34%;"></div>
              </div>
              <div class="seg-legend">
                <div>
                  <div style="font-size:13px; color:var(--text-muted); display:flex; align-items:center; gap:7px;">
                    <span style="width:8px; height:8px; background:var(--green-fill); display:inline-block;"></span>Paid
                  </div>
                  <div class="mono" id="s4-val-paid" style="font-size:22px; font-weight:700; margin-top:4px;">1,500.00 USDC</div>
                </div>
                <div style="border-left:1px solid rgba(244,236,225,0.12); padding-left:16px;">
                  <div style="font-size:13px; color:var(--text-muted); display:flex; align-items:center; gap:7px;">
                    <span style="width:8px; height:8px; background:#D49A3A; display:inline-block;"></span>Pending Approval
                  </div>
                  <div class="mono" id="s4-val-pending" style="font-size:22px; font-weight:700; margin-top:4px;">2,500.00 USDC</div>
                </div>
                <div style="border-left:1px solid rgba(244,236,225,0.12); padding-left:16px;">
                  <div style="font-size:13px; color:var(--text-muted); display:flex; align-items:center; gap:7px;">
                    <span style="width:8px; height:8px; background:var(--accent-copper); display:inline-block;"></span>Locked in Vault
                  </div>
                  <div class="mono" id="s4-val-locked" style="font-size:22px; font-weight:700; margin-top:4px;">2,000.00 USDC</div>
                </div>
              </div>
            </div>
          </div>

          <div class="guardrails-card">
            <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:10px; border-bottom:1px solid var(--border-subtle); margin-bottom:10px;">
              <span class="mono" style="font-size:12px; font-weight:700; letter-spacing:0.14em; color:var(--accent-gold);">SHIELD GUARDRAILS</span>
              <span class="mono" style="font-size:12px; color:var(--green-text); font-weight:600;">ON-CHAIN VERIFIED</span>
            </div>
            <div>
              <div class="guard-row">
                <span style="color:var(--text-muted);">Vault PDA</span>
                <span class="mono" style="color:var(--accent-copper); font-weight:600;">CKtq...jcaf</span>
              </div>
              <div class="guard-row">
                <span style="color:var(--text-muted);">Client Signer</span>
                <span class="mono">Alex Carter · EKw9...daLc</span>
              </div>
              <div class="guard-row">
                <span style="color:var(--text-muted);">Freelancer</span>
                <span class="mono" style="color:var(--accent-gold);">Sara Lin · AazA...6UeC</span>
              </div>
              <div class="guard-row">
                <span style="color:var(--text-muted);">Network Fees (Gas)</span>
                <span class="mono">SOL (~0.00001 SOL)</span>
              </div>
            </div>
            <div style="font-size:13px; color:var(--text-secondary); padding-top:10px; line-height:1.45;">
              <strong style="color:var(--text-primary);">Non-Custodial Lock:</strong> Funds stay sealed in the PDA vault until milestone approval.
            </div>
          </div>
        </div>

        <!-- ACTIVE MILESTONE ACTION BOX -->
        <div class="s4-action-card" id="s4-action-card">
          <div>
            <div style="display:flex; align-items:center; gap:14px; margin-bottom:8px;">
              <span class="mono" style="font-size:13px; font-weight:700; color:var(--accent-copper);">MILESTONE 02 OF 03</span>
              <span class="status-pill pill-submitted" id="s4-m-status">■ SUBMITTED</span>
            </div>
            <div style="font-size:24px; font-weight:700; color:var(--text-primary);">Core Escrow Logic &amp; Payout Engine</div>
            <div style="font-size:15px; color:var(--text-secondary); margin-top:4px;">Submitted by Sara Lin · Deliverable verified and ready for settlement.</div>
          </div>

          <div style="display:flex; align-items:center; gap:24px;">
            <div style="text-align:right;">
              <div class="mono" style="font-size:11px; color:var(--text-muted);">PAYOUT AMOUNT</div>
              <div class="mono" style="font-size:28px; font-weight:700; color:var(--text-primary);">2,500.00 <span style="font-size:15px; color:var(--accent-copper);">USDC</span></div>
            </div>
            <div class="primary-cta-btn" id="s4-release-btn" style="width:auto; padding:16px 28px; white-space:nowrap;">
              Approve &amp; Release 2,500.00 USDC
            </div>
          </div>
        </div>

        <!-- ON-CHAIN TX CONFIRMATION -->
        <div class="s4-tx-receipt" id="s4-tx-receipt">
          <div>✓ &nbsp;2,500.00 USDC RELEASED DIRECTLY TO SARA LIN (AazA...6UeC)</div>
          <div style="color:var(--text-primary);">TX: 4vK9mP...8xQr · CONFIRMED IN 0.4s</div>
        </div>
      </div>
    </div>

    <div class="click-ripple" id="s4-ripple" style="left:1565px; top:682px;"></div>
    <svg class="sim-cursor" id="s4-cursor" viewBox="0 0 28 28" fill="none">
      <path d="M5 3L23 13.5L14.8 15.8L11.5 24.5L5 3Z" fill="#F4ECE1" stroke="#182027" stroke-width="2" stroke-linejoin="round"/>
    </svg>
  </section>

  <!-- SCENE 5: PROTOCOL PROOF STRIP (18.8s - 21.2s) -->
  <section id="scene-5" class="scene">
    <div id="s5-kicker">BUILT FOR MODERN CLIENT–FREELANCER TEAMS</div>
    <div id="s5-title">Institutional trust. On-chain speed.</div>
    <div id="s5-grid">
      <div class="s5-cell" id="s5-c0">
        <div class="s5-num">USDC / EURC</div>
        <div class="s5-label">Stablecoin Deals</div>
        <div class="s5-desc">Agree in real dollar or euro value — never worry about crypto swings mid-project.</div>
      </div>
      <div class="s5-cell" id="s5-c1">
        <div class="s5-num">0% Custody</div>
        <div class="s5-label">Solana PDA Vaults</div>
        <div class="s5-desc">No middlemen holding your funds. Every release is enforced by on-chain signer rules.</div>
      </div>
      <div class="s5-cell" id="s5-c2">
        <div class="s5-num">&lt; 1 Sec</div>
        <div class="s5-label">Instant Settlement</div>
        <div class="s5-desc">Approve a milestone and settle directly to Phantom for fractions of a cent in SOL gas.</div>
      </div>
    </div>
  </section>

  <!-- SCENE 6: LOGO OUTRO (21.2s - 24.0s) -->
  <section id="scene-6" class="scene">
    <img id="s6-full-logo" src="${fullSrc}" alt="TierShield" />
    <div id="s6-tagline">Lock upfront. Deliver in tiers. <em>Settle instantly.</em></div>
    <div id="s6-cta-bar">
      <span>BUILT ON SOLANA</span>
      <span class="s6-sep">/</span>
      <span>USDC &amp; EURC ESCROW</span>
      <span class="s6-sep">/</span>
      <span style="color:var(--accent-gold);">FOLLOW FOR LAUNCH</span>
    </div>
  </section>

  <div id="progress-track"><div id="progress-fill"></div></div>
</div>

<script>
const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const prog = (t, start, end) => clamp((t - start) / (end - start));
const easeOutExpo = x => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeOutCubic = x => 1 - Math.pow(1 - x, 3);
const easeInOutCubic = x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a, b, p) => a + (b - a) * p;
const fmtMoney = n => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function sceneOpacity(t, start, end, fadeIn = 0.35, fadeOut = 0.35) {
  if (t < start || t > end) return 0;
  const inP = fadeIn > 0 ? clamp((t - start) / fadeIn) : 1;
  const outP = fadeOut > 0 ? clamp((end - t) / fadeOut) : 1;
  return Math.min(inP, outP);
}

const el = id => document.getElementById(id);

window.renderFrame = function renderFrame(t) {
  const TOTAL = 24.0;

  // Global architectural grid drift & bottom progress bar
  el('grid-layer').style.transform = \`translate(\${-t * 14}px, \${-t * 9}px)\`;
  el('ambient-glow').style.transform = \`scale(\${1 + Math.sin(t * 0.8) * 0.06})\`;
  el('progress-fill').style.width = \`\${clamp(t / TOTAL) * 100}%\`;

  // ==================== SCENE 1 (0.0 - 4.3s) ====================
  const s1Op = sceneOpacity(t, 0.0, 4.3, 0.25, 0.35);
  el('scene-1').style.opacity = s1Op;
  if (s1Op > 0) {
    const eb = easeOutExpo(prog(t, 0.08, 0.65));
    el('s1-eyebrow').style.opacity = eb;
    el('s1-eyebrow').style.transform = \`translateY(\${lerp(20, 0, eb)}px)\`;

    const l1 = easeOutExpo(prog(t, 0.25, 0.95));
    el('s1-line1').style.opacity = l1;
    el('s1-line1').style.transform = \`translateY(\${lerp(36, 0, l1)}px)\`;

    const l2 = easeOutExpo(prog(t, 0.55, 1.3));
    el('s1-line2').style.opacity = l2;
    el('s1-line2').style.transform = \`translateY(\${lerp(36, 0, l2)}px)\`;

    for (let i = 0; i < 4; i++) {
      const rp = easeOutCubic(prog(t, 1.25 + i * 0.16, 1.7 + i * 0.16));
      const sp = easeOutExpo(prog(t, 2.35 + i * 0.14, 2.75 + i * 0.14));
      el(\`risk-\${i}\`).style.opacity = rp * lerp(1, 0.55, sp);
      el(\`risk-\${i}\`).style.transform = \`translateY(\${lerp(22, 0, rp)}px)\`;
      el(\`strike-\${i}\`).style.transform = \`scaleX(\${sp})\`;
    }
  }

  // ==================== SCENE 2 (4.1 - 7.6s) ====================
  const s2Op = sceneOpacity(t, 4.1, 7.6, 0.35, 0.35);
  el('scene-2').style.opacity = s2Op;
  if (s2Op > 0) {
    const lp = easeOutExpo(prog(t, 4.2, 5.0));
    el('s2-logo-wrap').style.opacity = lp;
    el('s2-logo-wrap').style.transform = \`scale(\${lerp(0.78, 1, lp)})\`;
    el('s2-ring').style.transform = \`rotate(\${lerp(-18, 0, lp)}deg)\`;

    const kp = easeOutCubic(prog(t, 4.5, 5.05));
    el('s2-kicker').style.opacity = kp;
    el('s2-kicker').style.transform = \`translateY(\${lerp(16, 0, kp)}px)\`;

    const tp = easeOutExpo(prog(t, 4.6, 5.25));
    el('s2-title').style.opacity = tp;
    el('s2-title').style.transform = \`translateY(\${lerp(28, 0, tp)}px)\`;

    const subp = easeOutCubic(prog(t, 4.9, 5.5));
    el('s2-sub').style.opacity = subp;
    el('s2-sub').style.transform = \`translateY(\${lerp(20, 0, subp)}px)\`;

    const plWrap = easeOutCubic(prog(t, 5.2, 5.8));
    el('s2-pillars').style.opacity = plWrap;
    el('s2-pillars').style.transform = \`translateY(\${lerp(24, 0, plWrap)}px)\`;
  }

  // ==================== SCENE 3 (7.4 - 12.3s) ====================
  const s3Op = sceneOpacity(t, 7.4, 12.3, 0.35, 0.35);
  el('scene-3').style.opacity = s3Op;
  if (s3Op > 0) {
    const winP = easeOutExpo(prog(t, 7.5, 8.2));
    el('s3-window').style.opacity = winP;
    el('s3-window').style.transform = \`translateY(\${lerp(36, 0, winP)}px) scale(\${lerp(0.97, 1, winP)})\`;

    const m0 = easeOutCubic(prog(t, 8.1, 8.55));
    const m1 = easeOutCubic(prog(t, 8.55, 9.0));
    const m2 = easeOutCubic(prog(t, 9.0, 9.45));
    [m0, m1, m2].forEach((p, idx) => {
      el(\`s3-m\${idx}\`).style.opacity = p;
      el(\`s3-m\${idx}\`).style.transform = \`translateX(\${lerp(-24, 0, p)}px)\`;
    });

    const totalVal = 1500 * m0 + 2500 * m1 + 2000 * m2;
    el('s3-total').textContent = \`\${fmtMoney(totalVal)} USDC\`;

    // Cursor glide & click at t = 10.5s
    const cMove = easeInOutCubic(prog(t, 9.5, 10.35));
    const cVis = prog(t, 9.3, 9.6) * (1 - prog(t, 11.7, 12.0));
    el('s3-cursor').style.opacity = cVis;
    el('s3-cursor').style.left = \`\${lerp(1160, 1490, cMove)}px\`;
    el('s3-cursor').style.top = \`\${lerp(940, 845, cMove)}px\`;

    const isClicking = t >= 10.42 && t <= 10.62;
    const isLocked = t >= 10.55;
    el('s3-lock-btn').style.transform = isClicking ? 'scale(0.97)' : 'scale(1)';
    el('s3-lock-btn').style.background = isLocked ? '#3D845B' : '#D4865C';
    el('s3-lock-btn').style.borderColor = isLocked ? '#3D845B' : '#D4865C';
    el('s3-lock-btn').textContent = isLocked ? '✓  6,000.00 USDC Locked in Vault' : 'Lock 6,000.00 USDC in Vault';

    const ripP = prog(t, 10.45, 11.0);
    el('s3-ripple').style.opacity = ripP > 0 && ripP < 1 ? (1 - ripP) * 0.9 : 0;
    el('s3-ripple').style.transform = \`scale(\${lerp(0.35, 1.9, easeOutCubic(ripP))})\`;

    const toastP = easeOutExpo(prog(t, 10.65, 11.15));
    el('s3-locked-toast').style.opacity = toastP;
    el('s3-locked-toast').style.transform = \`translateY(\${lerp(12, 0, toastP)}px)\`;
  }

  // ==================== SCENE 4 (12.1 - 18.9s) ====================
  const s4Op = sceneOpacity(t, 12.1, 18.9, 0.35, 0.35);
  el('scene-4').style.opacity = s4Op;
  if (s4Op > 0) {
    const winP = easeOutExpo(prog(t, 12.2, 12.9));
    el('s4-window').style.opacity = winP;
    el('s4-window').style.transform = \`translateY(\${lerp(34, 0, winP)}px) scale(\${lerp(0.97, 1, winP)})\`;

    // Cursor glides to Approve & Release button and clicks at t = 15.1s
    const cMove = easeInOutCubic(prog(t, 13.7, 14.9));
    const cVis = prog(t, 13.5, 13.85) * (1 - prog(t, 17.8, 18.3));
    el('s4-cursor').style.opacity = cVis;
    el('s4-cursor').style.left = \`\${lerp(960, 1565, cMove)}px\`;
    el('s4-cursor').style.top = \`\${lerp(860, 678, cMove)}px\`;

    const isClicking = t >= 15.02 && t <= 15.22;
    const relP = easeInOutCubic(prog(t, 15.15, 16.05));
    const released = t >= 15.15;

    // Segmented Vault Bar & Numbers animate smoothly from 25% -> 66.66% Paid!
    const paidPct = lerp(25.0, 66.66, relP);
    const pendingPct = lerp(41.66, 0.0, relP);
    el('s4-seg-paid').style.width = \`\${paidPct}%\`;
    el('s4-seg-pending').style.width = \`\${pendingPct}%\`;
    el('s4-seg-locked').style.width = '33.34%';

    el('s4-val-paid').textContent = \`\${fmtMoney(lerp(1500, 4000, relP))} USDC\`;
    el('s4-val-pending').textContent = \`\${fmtMoney(lerp(2500, 0, relP))} USDC\`;
    el('s4-val-locked').textContent = '2,000.00 USDC';

    // Button & Badge state flip
    const btn = el('s4-release-btn');
    btn.style.transform = isClicking ? 'scale(0.97)' : 'scale(1)';
    btn.style.background = released ? '#3D845B' : '#D4865C';
    btn.style.borderColor = released ? '#3D845B' : '#D4865C';
    btn.textContent = released ? '✓  Approved & Released' : 'Approve & Release 2,500.00 USDC';

    const statusBadge = el('s4-m-status');
    statusBadge.className = released ? 'status-pill pill-approved' : 'status-pill pill-submitted';
    statusBadge.textContent = released ? '■ APPROVED' : '■ SUBMITTED';

    el('s4-action-card').style.borderColor = released ? 'rgba(156, 199, 172, 0.48)' : 'rgba(212, 134, 92, 0.42)';

    const ripP = prog(t, 15.05, 15.65);
    el('s4-ripple').style.opacity = ripP > 0 && ripP < 1 ? (1 - ripP) * 0.95 : 0;
    el('s4-ripple').style.transform = \`scale(\${lerp(0.35, 2.0, easeOutCubic(ripP))})\`;

    const txP = easeOutExpo(prog(t, 15.45, 16.05));
    el('s4-tx-receipt').style.opacity = txP;
    el('s4-tx-receipt').style.transform = \`translateY(\${lerp(16, 0, txP)}px)\`;
  }

  // ==================== SCENE 5 (18.7 - 21.3s) ====================
  const s5Op = sceneOpacity(t, 18.7, 21.3, 0.3, 0.32);
  el('scene-5').style.opacity = s5Op;
  if (s5Op > 0) {
    const hp = easeOutExpo(prog(t, 18.8, 19.35));
    el('s5-kicker').style.opacity = hp;
    el('s5-title').style.opacity = hp;
    el('s5-title').style.transform = \`translateY(\${lerp(22, 0, hp)}px)\`;

    for (let i = 0; i < 3; i++) {
      const cp = easeOutExpo(prog(t, 19.05 + i * 0.18, 19.65 + i * 0.18));
      el(\`s5-c\${i}\`).style.opacity = cp;
      el(\`s5-c\${i}\`).style.transform = \`translateY(\${lerp(24, 0, cp)}px)\`;
    }
  }

  // ==================== SCENE 6: OUTRO (21.1 - 24.0s) ====================
  const s6Op = sceneOpacity(t, 21.1, 24.0, 0.38, 0.0);
  el('scene-6').style.opacity = s6Op;
  if (s6Op > 0) {
    const lp = easeOutExpo(prog(t, 21.2, 22.0));
    el('s6-full-logo').style.opacity = lp;
    el('s6-full-logo').style.transform = \`scale(\${lerp(0.92, 1, lp)})\`;

    const tp = easeOutCubic(prog(t, 21.6, 22.3));
    el('s6-tagline').style.opacity = tp;
    el('s6-tagline').style.transform = \`translateY(\${lerp(20, 0, tp)}px)\`;

    const bp = easeOutCubic(prog(t, 22.0, 22.7));
    el('s6-cta-bar').style.opacity = bp;
    el('s6-cta-bar').style.transform = \`translateY(\${lerp(16, 0, bp)}px)\`;
  }
};

window.renderFrame(0);
</script>
</body>
</html>`;

const outPath = path.join(__dirname, 'scene.html');
fs.writeFileSync(outPath, html, 'utf8');
console.log('Generated scene.html:', outPath, `(${(html.length / 1024).toFixed(1)} KB)`);
