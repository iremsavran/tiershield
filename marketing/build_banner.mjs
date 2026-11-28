import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const logoDir = path.resolve(__dirname, '../app/src/assets/logo');

const iconBase64 = fs.readFileSync(path.join(logoDir, 'logo-icon-dark.png')).toString('base64');
const fullBase64 = fs.readFileSync(path.join(logoDir, 'logo-full-dark.png')).toString('base64');

const iconSrc = `data:image/png;base64,${iconBase64}`;
const fullSrc = `data:image/png;base64,${fullBase64}`;

// 1500x500 Ultra-Minimal X Header Banner (Centered safe zone, zero boxes/clutter)
const bannerHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1500, initial-scale=1.0" />
<title>TierShield — Minimal X Banner (1500x500)</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..600;1,8..60,400..600&display=swap" rel="stylesheet">
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body {
  width: 1500px;
  height: 500px;
  overflow: hidden;
  background: #12181E;
  color: #F4ECE1;
  -webkit-font-smoothing: antialiased;
}

#banner {
  position: relative;
  width: 1500px;
  height: 500px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: radial-gradient(ellipse 68% 95% at 50% 48%, #202A34 0%, #141B22 62%, #0F141A 100%);
  overflow: hidden;
}

#grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, rgba(244, 236, 225, 0.032) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(244, 236, 225, 0.032) 1px, transparent 1px);
  background-size: 56px 56px;
}

#glow {
  position: absolute;
  width: 780px;
  height: 440px;
  background: radial-gradient(circle, rgba(212, 134, 92, 0.16) 0%, rgba(230, 184, 106, 0.05) 42%, rgba(18, 24, 30, 0) 72%);
  filter: blur(28px);
}

#content {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

#logo {
  height: 118px;
  object-fit: contain;
  margin-bottom: 22px;
  filter: drop-shadow(0 14px 32px rgba(0, 0, 0, 0.45));
}

#tagline {
  font-family: 'Source Serif 4', Georgia, serif;
  font-optical-sizing: auto;
  font-size: 46px;
  font-weight: 500;
  letter-spacing: -0.02em;
  line-height: 1.1;
  color: #F4ECE1;
}

#tagline em {
  font-style: italic;
  color: #D4865C;
}

#sub {
  margin-top: 18px;
  font-family: 'IBM Plex Mono', Consolas, monospace;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.28em;
  color: #8E9AA4;
  text-transform: uppercase;
}

#bottom-hairline {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent 10%, rgba(212, 134, 92, 0.65) 50%, transparent 90%);
}
</style>
</head>
<body>
<div id="banner">
  <div id="grid"></div>
  <div id="glow"></div>
  <div id="content">
    <img id="logo" src="${fullSrc}" alt="TierShield" />
    <div id="tagline">Lock. Deliver. <em>Settle.</em></div>
    <div id="sub">SOLANA MILESTONE ESCROW</div>
  </div>
  <div id="bottom-hairline"></div>
</div>
</body>
</html>`;

// 400x400 Matching X Profile Avatar (Shield + TierShield App Name inside circular safe zone)
const avatarHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=400, initial-scale=1.0" />
<title>TierShield — X Avatar With Name (400x400)</title>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body {
  width: 400px;
  height: 400px;
  overflow: hidden;
  background: #12181E;
}
#avatar {
  position: relative;
  width: 400px;
  height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 50% 45%, #24303B 0%, #161E26 64%, #10161C 100%);
}
#grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, rgba(244, 236, 225, 0.04) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(244, 236, 225, 0.04) 1px, transparent 1px);
  background-size: 32px 32px;
}
#glow {
  position: absolute;
  width: 280px;
  height: 280px;
  background: radial-gradient(circle, rgba(212, 134, 92, 0.24) 0%, rgba(230, 184, 106, 0.07) 45%, rgba(18, 24, 30, 0) 74%);
  filter: blur(18px);
}
#brand-full {
  position: relative;
  height: 218px;
  max-width: 285px;
  object-fit: contain;
  transform: translateY(-4px);
  filter: drop-shadow(0 14px 28px rgba(0, 0, 0, 0.55));
}
</style>
</head>
<body>
<div id="avatar">
  <div id="grid"></div>
  <div id="glow"></div>
  <img id="brand-full" src="${fullSrc}" alt="TierShield" />
</div>
</body>
</html>`;

fs.writeFileSync(path.join(__dirname, 'banner.html'), bannerHtml, 'utf8');
fs.writeFileSync(path.join(__dirname, 'avatar.html'), avatarHtml, 'utf8');
console.log('Generated banner.html and avatar.html');
