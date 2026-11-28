import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1600, initial-scale=1.0" />
<title>TierShield — The Problem Slide Visual (1600x900)</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,500..700;1,8..60,400..600&display=swap" rel="stylesheet">
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body {
  width: 1600px;
  height: 900px;
  overflow: hidden;
  background: #141B22;
  color: #F4ECE1;
  font-family: 'IBM Plex Sans', 'Segoe UI', sans-serif;
  -webkit-font-smoothing: antialiased;
}

#canvas {
  position: relative;
  width: 1600px;
  height: 900px;
  background: radial-gradient(ellipse 85% 90% at 50% 48%, #212B35 0%, #161E26 62%, #11171D 100%);
  padding: 52px 64px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
}

#grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, rgba(244, 236, 225, 0.04) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(244, 236, 225, 0.04) 1px, transparent 1px);
  background-size: 52px 52px;
  pointer-events: none;
}

#glow-center {
  position: absolute;
  width: 680px;
  height: 460px;
  left: 460px;
  top: 210px;
  background: radial-gradient(circle, rgba(232, 111, 107, 0.16) 0%, rgba(212, 134, 92, 0.08) 42%, rgba(20, 27, 34, 0) 74%);
  filter: blur(30px);
  pointer-events: none;
}

.mono {
  font-family: 'IBM Plex Mono', Consolas, monospace;
  font-variant-numeric: tabular-nums;
}

.serif {
  font-family: 'Source Serif 4', Georgia, serif;
  font-optical-sizing: auto;
}

/* Header strip */
.top-strip {
  position: relative;
  z-index: 2;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 22px;
  border-bottom: 1px solid rgba(244, 236, 225, 0.14);
}

.top-left {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.16em;
  color: #C5CDD4;
}

.dot-danger {
  width: 10px;
  height: 10px;
  background: #E86F6B;
  display: inline-block;
}

.top-badge {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #F07874;
  background: rgba(240, 120, 116, 0.12);
  border: 1px solid rgba(240, 120, 116, 0.38);
  padding: 8px 16px;
  border-radius: 2px;
}

/* Center broken payment flow diagram */
.diagram-row {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: 1fr 310px 1fr;
  align-items: stretch;
  gap: 0;
  margin: 26px 0;
  flex: 1;
}

.pole-card {
  background: rgba(34, 44, 54, 0.92);
  border: 1px solid rgba(244, 236, 225, 0.16);
  border-radius: 3px;
  padding: 36px 38px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.38);
}

.pole-card.client-card {
  border-top: 3px solid #D4865C;
}

.pole-card.freelancer-card {
  border-top: 3px solid #E6B86A;
}

.pole-kicker {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.14em;
  margin-bottom: 14px;
}

.pole-title {
  font-size: 40px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.1;
  color: #F4ECE1;
  margin-bottom: 12px;
}

.pole-desc {
  font-size: 19px;
  color: #B9C3CC;
  line-height: 1.45;
}

.risk-rows {
  margin-top: 26px;
  border-top: 1px solid rgba(244, 236, 225, 0.12);
  border-bottom: 1px solid rgba(244, 236, 225, 0.12);
  display: flex;
  flex-direction: column;
}

.risk-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 13px 0;
  border-bottom: 1px solid rgba(244, 236, 225, 0.08);
  font-size: 13px;
  letter-spacing: 0.08em;
}
.risk-row:last-child { border-bottom: none; }
.risk-row-k { color: #8E9AA4; }
.risk-row-v { color: #F4ECE1; font-weight: 600; }
.risk-row-v.bad { color: #F07874; }

.metric-box {
  margin-top: 24px;
  background: #172028;
  border: 1px solid rgba(244, 236, 225, 0.12);
  border-radius: 2px;
  padding: 22px 24px;
}

.metric-label {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #8E9AA4;
  margin-bottom: 12px;
}

.risk-bar-track {
  width: 100%;
  height: 16px;
  background: rgba(244, 236, 225, 0.08);
  border: 1px solid rgba(240, 120, 116, 0.35);
  border-radius: 2px;
  overflow: hidden;
  display: flex;
}

.risk-bar-fill {
  width: 100%;
  height: 100%;
  background: repeating-linear-gradient(
    -45deg,
    #D45B57,
    #D45B57 12px,
    #B6433F 12px,
    #B6433F 24px
  );
}

.metric-foot {
  margin-top: 12px;
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  color: #F07874;
  font-weight: 600;
}

/* Center Fracture Column */
.gap-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
  padding: 0 18px;
}

.gap-node {
  position: relative;
  z-index: 3;
  background: #182028;
  border: 1px solid rgba(240, 120, 116, 0.55);
  border-radius: 3px;
  padding: 24px 20px;
  width: 248px;
  text-align: center;
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.55);
}

.gap-x {
  width: 46px;
  height: 46px;
  margin: 0 auto 14px;
  border: 1px solid rgba(240, 120, 116, 0.55);
  background: rgba(240, 120, 116, 0.14);
  color: #F07874;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  font-weight: 700;
  border-radius: 2px;
}

.gap-title {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #F4ECE1;
  margin-bottom: 8px;
}

.gap-sub {
  font-size: 13px;
  color: #F07874;
  line-height: 1.4;
}

.gap-tags {
  margin-top: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 248px;
  position: relative;
  z-index: 3;
}

.gap-tag {
  background: rgba(24, 32, 40, 0.92);
  border: 1px solid rgba(244, 236, 225, 0.14);
  padding: 9px 12px;
  font-size: 13px;
  font-weight: 600;
  color: #C5CDD4;
  text-align: center;
  border-radius: 2px;
  letter-spacing: 0.06em;
}

/* Bottom summary strip */
.bottom-strip {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border: 1px solid rgba(244, 236, 225, 0.14);
  background: rgba(23, 32, 40, 0.9);
  border-radius: 2px;
}

.b-cell {
  padding: 18px 24px;
  border-right: 1px solid rgba(244, 236, 225, 0.12);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.b-cell:last-child { border-right: none; }
.b-k { font-size: 13px; color: #8E9AA4; letter-spacing: 0.1em; }
.b-v { font-size: 16px; font-weight: 700; color: #F07874; }
</style>
</head>
<body>
<div id="canvas">
  <div id="grid"></div>
  <div id="glow-center"></div>

  <!-- Top Telemetry Header -->
  <div class="top-strip">
    <div class="top-left mono">
      <span class="dot-danger"></span>
      <span>STATUS QUO · BROKEN FREELANCE SETTLEMENT</span>
    </div>
    <div class="top-badge mono">NO ON-CHAIN GUARDRAILS</div>
  </div>

  <!-- Center Diagram -->
  <div class="diagram-row">
    <!-- Left: Client Risk -->
    <div class="pole-card client-card">
      <div>
        <div class="pole-kicker mono">
          <span style="color:#D4865C;">01 / CLIENT SIDE</span>
          <span style="color:#F07874;">HIGH EXPOSURE</span>
        </div>
        <div class="pole-title serif">Upfront Blind Trust</div>
        <div class="pole-desc">Deposits leave the client's control before any milestone ships — with zero automated refund protection.</div>
        <div class="risk-rows mono">
          <div class="risk-row">
            <span class="risk-row-k">FUNDS CUSTODY</span>
            <span class="risk-row-v bad">IRREVERSIBLE WIRE</span>
          </div>
          <div class="risk-row">
            <span class="risk-row-k">DELIVERY PROOF</span>
            <span class="risk-row-v">UNVERIFIED UPFRONT</span>
          </div>
          <div class="risk-row">
            <span class="risk-row-k">ABORT / REFUND</span>
            <span class="risk-row-v bad">NONE · MANUAL DISPUTE</span>
          </div>
        </div>
      </div>

      <div class="metric-box">
        <div class="metric-label mono">
          <span>CAPITAL AT RISK UPFRONT</span>
          <span style="color:#F07874;">100% UNPROTECTED</span>
        </div>
        <div class="risk-bar-track">
          <div class="risk-bar-fill"></div>
        </div>
        <div class="metric-foot mono">
          <span>✕ No delivery check</span>
          <span>✕ No lock rule</span>
        </div>
      </div>
    </div>

    <!-- Center: Trust Gap -->
    <div class="gap-col">
      <!-- Broken horizontal dashed connectors -->
      <svg width="310" height="60" viewBox="0 0 310 60" style="position:absolute; top:188px; left:0; z-index:1;">
        <line x1="0" y1="30" x2="110" y2="30" stroke="#D4865C" stroke-width="2" stroke-dasharray="7 7" opacity="0.7" />
        <line x1="200" y1="30" x2="310" y2="30" stroke="#E6B86A" stroke-width="2" stroke-dasharray="7 7" opacity="0.7" />
      </svg>

      <div class="gap-node">
        <div class="gap-x mono">✕</div>
        <div class="gap-title mono">BLIND TRUST GAP</div>
        <div class="gap-sub mono">All-or-nothing payouts fail both sides</div>
      </div>

      <div class="gap-tags mono">
        <div class="gap-tag">10–20% MIDDLEMAN FEES</div>
        <div class="gap-tag">DISPUTE &amp; CHARGEBACK FRICTION</div>
      </div>
    </div>

    <!-- Right: Freelancer Risk -->
    <div class="pole-card freelancer-card">
      <div>
        <div class="pole-kicker mono">
          <span style="color:#E6B86A;">02 / FREELANCER SIDE</span>
          <span style="color:#F07874;">VALUE EROSION</span>
        </div>
        <div class="pole-title serif">Delayed &amp; Volatile Pay</div>
        <div class="pole-desc">Work ships first while invoices stall — and non-stable crypto payouts lose real value mid-project.</div>
        <div class="risk-rows mono">
          <div class="risk-row">
            <span class="risk-row-k">WORK SEQUENCE</span>
            <span class="risk-row-v bad">SHIP FIRST · HOPE LATER</span>
          </div>
          <div class="risk-row">
            <span class="risk-row-k">PAYOUT ASSET</span>
            <span class="risk-row-v">UNHEDGED / SLOW WIRE</span>
          </div>
          <div class="risk-row">
            <span class="risk-row-k">SETTLEMENT GUARANTEE</span>
            <span class="risk-row-v bad">NONE · VERBAL PROMISE</span>
          </div>
        </div>
      </div>

      <div class="metric-box">
        <div class="metric-label mono">
          <span>PAYOUT VALUE SWING</span>
          <span style="color:#F07874;">-18.4% VOLATILITY</span>
        </div>
        <!-- Clean vector volatility dip chart -->
        <svg width="100%" height="58" viewBox="0 0 460 58" preserveAspectRatio="none" style="display:block;">
          <line x1="0" y1="14" x2="452" y2="14" stroke="rgba(244,236,225,0.1)" stroke-dasharray="4 4" />
          <path d="M 0 14 L 78 16 L 145 10 L 210 26 L 285 22 L 352 44 L 452 49" fill="none" stroke="#F07874" stroke-width="3" />
          <path d="M 0 14 L 78 16 L 145 10 L 210 26 L 285 22 L 352 44 L 452 49 L 452 58 L 0 58 Z" fill="rgba(240,120,116,0.14)" />
          <circle cx="452" cy="49" r="5" fill="#F07874" />
        </svg>
        <div class="metric-foot mono">
          <span>✕ 30+ day late invoices</span>
          <span>✕ Ghosted payouts</span>
        </div>
      </div>
    </div>
  </div>

  <!-- Bottom Metrics Strip -->
  <div class="bottom-strip mono">
    <div class="b-cell">
      <span class="b-k">CODE ENFORCEMENT</span>
      <span class="b-v">0%</span>
    </div>
    <div class="b-cell">
      <span class="b-k">SETTLEMENT DELAY</span>
      <span class="b-v">DAYS – WEEKS</span>
    </div>
    <div class="b-cell">
      <span class="b-k">COUNTERPARTY RISK</span>
      <span class="b-v">UNMITIGATED</span>
    </div>
  </div>
</div>
</body>
</html>`;

const outPath = path.join(__dirname, 'slide-problem.html');
fs.writeFileSync(outPath, html, 'utf8');
console.log('Generated slide-problem.html:', outPath);
