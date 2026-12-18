import * as THREE from 'three';
import { createRng } from './toon.js';

const JP_FONT =
  '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "PingFang SC", "Noto Sans CJK JP", "Microsoft YaHei", sans-serif';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTex(canvas, opts = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.wrapS = opts.wrapS ?? THREE.ClampToEdgeWrapping;
  tex.wrapT = opts.wrapT ?? THREE.ClampToEdgeWrapping;
  if (opts.repeat) tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  tex.anisotropy = opts.anisotropy ?? 8;
  tex.needsUpdate = true;
  return tex;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStar(ctx, cx, cy, outerR, innerR, points = 4, color = '#fff7d6') {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Main wraparound convenience store fascia sign: "ほしのマート HOSHINO MART 24"
 * Original iconic tri-stripe Japanese konbini palette (emerald teal, warm cream, tangerine).
 */
export function createFasciaTexture(variant = 'front') {
  const [c, ctx] = makeCanvas(variant === 'front' ? 2048 : 1024, 320);
  const w = c.width;
  const h = c.height;

  // Warm illuminated cream lightbox backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#fff7e4');
  bg.addColorStop(0.5, '#fffdf5');
  bg.addColorStop(1, '#f4ebd4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical diffuser ribbing for authentic lightbox look
  ctx.fillStyle = 'rgba(200, 180, 140, 0.08)';
  for (let x = 0; x < w; x += 48) {
    ctx.fillRect(x, 0, 3, h);
  }

  // Iconic top teal stripe & bottom orange-red + teal stripes
  ctx.fillStyle = '#158f74';
  ctx.fillRect(0, 0, w, 58);
  ctx.fillStyle = '#22b391';
  ctx.fillRect(0, 58, w, 14);

  ctx.fillStyle = '#ee7430';
  ctx.fillRect(0, h - 72, w, 34);
  ctx.fillStyle = '#158f74';
  ctx.fillRect(0, h - 38, w, 38);

  // Subtle top/bottom vignette shadow inside lightbox frame
  ctx.fillStyle = 'rgba(18, 28, 40, 0.14)';
  ctx.fillRect(0, 0, w, 10);
  ctx.fillRect(0, h - 10, w, 10);

  if (variant === 'front') {
    // Center Emblem + Japanese Wordmark + 24 badge
    const cx = w * 0.48;
    // Star badge circle
    ctx.save();
    ctx.fillStyle = '#158f74';
    drawRoundedRect(ctx, cx - 560, 96, 118, 118, 24);
    ctx.fill();
    drawStar(ctx, cx - 501, 155, 44, 15, 4, '#ffd35a');
    drawStar(ctx, cx - 472, 122, 16, 5, 4, '#fff8e0');
    ctx.restore();

    ctx.fillStyle = '#125a4d';
    ctx.font = `900 104px ${JP_FONT}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('ほしのマート', cx - 418, 148);

    ctx.fillStyle = '#e56625';
    ctx.font = `800 32px ${JP_FONT}`;
    ctx.fillText('HOSHINO  MART  ·  OPEN 24 HOURS', cx - 410, 212);

    // Right 24h rounded badge
    drawRoundedRect(ctx, cx + 310, 98, 240, 112, 22);
    ctx.fillStyle = '#ee7430';
    ctx.fill();
    ctx.strokeStyle = '#158f74';
    ctx.lineWidth = 7;
    ctx.stroke();

    ctx.fillStyle = '#fff9ee';
    ctx.font = `900 58px ${JP_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('24h', cx + 390, 156);
    ctx.font = `700 28px ${JP_FONT}`;
    ctx.fillText('ATM', cx + 492, 138);
    ctx.fillText('酒·煙', cx + 492, 174);

    // Small Japanese sub-labels along far left & right
    ctx.fillStyle = '#146f5c';
    ctx.font = `700 34px ${JP_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('お弁当・おにぎり', 78, 156);
    ctx.textAlign = 'right';
    ctx.fillText('淹れたてコーヒー', w - 76, 156);
  } else {
    // Side fascia
    const cx = w * 0.5;
    ctx.save();
    ctx.fillStyle = '#158f74';
    drawRoundedRect(ctx, cx - 390, 96, 112, 112, 22);
    ctx.fill();
    drawStar(ctx, cx - 334, 152, 40, 14, 4, '#ffd35a');
    ctx.restore();

    ctx.fillStyle = '#125a4d';
    ctx.font = `900 92px ${JP_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ほしのマート', cx - 252, 148);

    ctx.fillStyle = '#e56625';
    ctx.font = `800 30px ${JP_FONT}`;
    ctx.fillText('HOSHINO MART · 24H · ATM', cx - 246, 208);
  }

  return toTex(c);
}

/**
 * Vertical projecting blade sign on store corner.
 */
export function createBladeSignTexture() {
  const [c, ctx] = makeCanvas(384, 1024);
  const w = c.width;
  const h = c.height;

  ctx.fillStyle = '#fff9ec';
  ctx.fillRect(0, 0, w, h);

  // Side accent border stripes
  ctx.fillStyle = '#158f74';
  ctx.fillRect(0, 0, 26, h);
  ctx.fillRect(w - 26, 0, 26, h);

  // Top emblem band
  ctx.fillStyle = '#158f74';
  ctx.fillRect(0, 0, w, 198);
  drawStar(ctx, w / 2, 100, 62, 22, 4, '#ffd35a');
  drawStar(ctx, w / 2 + 48, 56, 20, 7, 4, '#fff8e0');

  // Vertical brand chars
  ctx.fillStyle = '#125a4d';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = ['ほ', 'し', 'の'];
  ctx.font = `900 108px ${JP_FONT}`;
  chars.forEach((ch, idx) => ctx.fillText(ch, w / 2, 286 + idx * 116));

  // Divider strip
  ctx.fillStyle = '#ee7430';
  ctx.fillRect(26, 610, w - 52, 18);

  // Service blocks
  const blocks = [
    { label: '24h', bg: '#158f74', fg: '#fff9ec', y: 660, hh: 92, fs: 56 },
    { label: 'ATM', bg: '#2178a6', fg: '#fff9ec', y: 766, hh: 72, fs: 42 },
    { label: 'お弁当·酒', bg: '#ee7430', fg: '#fff9ec', y: 852, hh: 72, fs: 38 },
  ];
  for (const b of blocks) {
    drawRoundedRect(ctx, 48, b.y, w - 96, b.hh, 16);
    ctx.fillStyle = b.bg;
    ctx.fill();
    ctx.fillStyle = b.fg;
    ctx.font = `900 ${b.fs}px ${JP_FONT}`;
    ctx.fillText(b.label, w / 2, b.y + b.hh / 2 + 2);
  }

  // Bottom bar
  ctx.fillStyle = '#158f74';
  ctx.fillRect(0, h - 66, w, 66);
  ctx.fillStyle = '#fff9ec';
  ctx.font = `800 28px ${JP_FONT}`;
  ctx.fillText('OPEN EVERY DAY', w / 2, h - 32);

  return toTex(c);
}

/**
 * Vending machine illuminated front panel texture.
 */
export function createVendingFrontTexture() {
  const [c, ctx] = makeCanvas(512, 1024);
  const w = c.width;
  const h = c.height;
  const rng = createRng(991);

  // Off-white / soft steel casing
  ctx.fillStyle = '#ebf0f4';
  ctx.fillRect(0, 0, w, h);

  // Header brand stripe (soft sky blue & aqua)
  const hdr = ctx.createLinearGradient(0, 0, w, 0);
  hdr.addColorStop(0, '#1e88b8');
  hdr.addColorStop(1, '#31b4aa');
  ctx.fillStyle = hdr;
  ctx.fillRect(0, 0, w, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 38px ${JP_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DRINK  ·  冷たい飲み物', w / 2, 48);

  // Illuminated showcase window
  drawRoundedRect(ctx, 28, 114, w - 56, 470, 14);
  ctx.fillStyle = '#f8fdff';
  ctx.fill();
  ctx.strokeStyle = '#9db2c4';
  ctx.lineWidth = 6;
  ctx.stroke();

  const colors = [
    '#2cb56c',
    '#e44d42',
    '#3291db',
    '#f4b53c',
    '#8c5838',
    '#79c4e6',
    '#eb78a1',
    '#c7df63',
    '#ffffff',
  ];

  // 3 Rows of cans / PET bottles
  for (let row = 0; row < 3; row++) {
    const shelfY = 140 + row * 148;
    // Soft shelf strip
    ctx.fillStyle = '#d8e4ec';
    ctx.fillRect(36, shelfY + 94, w - 72, 10);

    // Cold/hot strip (row 2 mixes warm red buttons!)
    ctx.fillStyle = row === 2 ? '#e65a44' : '#2f82cb';
    ctx.fillRect(38, shelfY + 108, w - 76, 18);

    const cols = 7;
    const gap = (w - 92) / cols;
    for (let col = 0; col < cols; col++) {
      const bx = 46 + col * gap + 8;
      const bw = gap - 22;
      const isBottle = row === 0 || (row === 1 && col % 2 === 0);
      const bh = isBottle ? 78 : 54;
      const by = shelfY + 92 - bh;
      const mainCol = colors[Math.floor(rng() * colors.length)];

      // Bottle/can silhouette
      if (isBottle) {
        ctx.fillStyle = '#708496';
        ctx.fillRect(bx + bw * 0.3, by - 8, bw * 0.4, 9);
        drawRoundedRect(ctx, bx + 2, by, bw - 4, bh, 8);
      } else {
        drawRoundedRect(ctx, bx + 3, by, bw - 6, bh, 5);
      }
      ctx.fillStyle = mainCol;
      ctx.fill();

      // Label stripe & specular highlight
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.fillRect(bx + 4, by + bh * 0.32, bw - 8, bh * 0.24);
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.fillRect(bx + 7, by + 5, 5, bh - 12);

      // Push button on cold/hot rail
      ctx.fillStyle = row === 2 && col > 3 ? '#ff9860' : '#b7e7ff';
      drawRoundedRect(ctx, bx + 4, shelfY + 111, bw - 8, 12, 4);
      ctx.fill();

      // Tiny price text
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 10px ${JP_FONT}`;
      ctx.fillText(row === 2 ? '¥140' : '¥130', bx + bw / 2, shelfY + 117);
    }
  }

  // Control middle bar (coin slot, digital LED, IC card, bill slot)
  ctx.fillStyle = '#dde5ed';
  ctx.fillRect(28, 604, w - 56, 118);

  // Digital 7-seg readout
  drawRoundedRect(ctx, 190, 626, 108, 38, 6);
  ctx.fillStyle = '#18242c';
  ctx.fill();
  ctx.fillStyle = '#6bffad';
  ctx.font = `700 24px monospace`;
  ctx.fillText('130', 244, 646);

  // Coin slot
  ctx.fillStyle = '#404c5c';
  ctx.beginPath();
  ctx.arc(386, 650, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#151b24';
  ctx.fillRect(383, 636, 6, 28);

  // IC touch pad
  drawRoundedRect(ctx, 64, 626, 98, 72, 10);
  ctx.fillStyle = '#1e78aa';
  ctx.fill();
  ctx.fillStyle = '#e5f8ff';
  ctx.font = `800 18px ${JP_FONT}`;
  ctx.fillText('IC', 113, 662);

  // Bill slot
  drawRoundedRect(ctx, 190, 676, 116, 26, 4);
  ctx.fillStyle = '#2c3642';
  ctx.fill();

  // Dispense pickup bin
  drawRoundedRect(ctx, 48, 756, w - 96, 178, 16);
  ctx.fillStyle = '#1e2736';
  ctx.fill();
  ctx.fillStyle = '#314155';
  ctx.fillRect(62, 770, w - 124, 52);

  // Lower blue eco band
  ctx.fillStyle = '#1e88b8';
  ctx.fillRect(0, 962, w, 62);
  ctx.fillStyle = '#dff6ff';
  ctx.font = `700 20px ${JP_FONT}`;
  ctx.fillText('ECO · 24H REFRESH', w / 2, 993);

  return toTex(c);
}

/**
 * Interior hanging lightbox signs
 */
export function createInteriorSignTexture(label, bgHex, accentHex, textHex = '#ffffff') {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 512, 18);
  ctx.fillRect(0, 110, 512, 18);

  ctx.fillStyle = textHex;
  ctx.font = `900 54px ${JP_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 66);
  return toTex(c);
}

/**
 * Window promotional decals (mostly transparent so interior stays crystal clear!)
 */
export function createWindowDecalTexture(mode = 'left') {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  if (mode === 'left') {
    // Bottom-left cozy Oden promo poster
    drawRoundedRect(ctx, 26, 265, 198, 215, 14);
    ctx.fillStyle = 'rgba(255, 244, 218, 0.94)';
    ctx.fill();
    ctx.strokeStyle = '#c85a32';
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.fillStyle = '#b93f24';
    ctx.font = `900 30px ${JP_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('季節限定', 125, 315);
    ctx.fillStyle = '#2e221b';
    ctx.font = `900 54px ${JP_FONT}`;
    ctx.fillText('おでん', 125, 378);
    // Cute bowl icon
    ctx.fillStyle = '#d98842';
    ctx.beginPath();
    ctx.arc(125, 422, 30, 0, Math.PI, false);
    ctx.fill();
    ctx.fillStyle = '#f8e6bd';
    ctx.fillRect(102, 412, 46, 12);
    ctx.fillStyle = '#5a8f63';
    ctx.font = `700 20px ${JP_FONT}`;
    ctx.fillText('¥110〜', 125, 462);

    // Small top-right corner badge
    drawRoundedRect(ctx, 370, 22, 120, 48, 24);
    ctx.fillStyle = 'rgba(21, 143, 116, 0.92)';
    ctx.fill();
    ctx.fillStyle = '#fff9ec';
    ctx.font = `800 22px ${JP_FONT}`;
    ctx.fillText('Wi-Fi', 430, 53);
  } else if (mode === 'right') {
    // Bottom-right Coffee sticker
    drawRoundedRect(ctx, 305, 280, 182, 200, 14);
    ctx.fillStyle = 'rgba(54, 38, 30, 0.92)';
    ctx.fill();
    ctx.strokeStyle = '#e8b366';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = '#f7d598';
    ctx.font = `800 24px ${JP_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('HOSHINO CAFÉ', 396, 322);
    ctx.fillStyle = '#fff8ea';
    ctx.font = `900 32px ${JP_FONT}`;
    ctx.fillText('淹れたて', 396, 370);
    ctx.fillText('コーヒー', 396, 408);
    ctx.fillStyle = '#ffd166';
    ctx.font = `900 34px ${JP_FONT}`;
    ctx.fillText('¥120', 396, 456);
  } else {
    // Sliding door minimalist safety stripes + crisp centered badge
    ctx.fillStyle = 'rgba(21, 143, 116, 0.92)';
    ctx.fillRect(0, 260, 512, 18);
    ctx.fillStyle = 'rgba(238, 116, 48, 0.92)';
    ctx.fillRect(0, 278, 512, 12);
    ctx.fillStyle = 'rgba(255, 252, 242, 0.94)';
    ctx.fillRect(0, 248, 512, 12);

    drawRoundedRect(ctx, 178, 200, 156, 36, 18);
    ctx.fillStyle = 'rgba(21, 143, 116, 0.86)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff9ec';
    ctx.font = `800 20px ${JP_FONT}`;
    ctx.fillText('AUTO', 256, 224);
  }

  return toTex(c);
}

/**
 * Community bulletin / poster board texture.
 */
export function createBulletinBoardTexture() {
  const [c, ctx] = makeCanvas(512, 384);
  ctx.fillStyle = '#c49d72';
  ctx.fillRect(0, 0, 512, 384);

  // Cork speckles
  const rng = createRng(707);
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(130, 88, 50, 0.25)' : 'rgba(240, 210, 170, 0.2)';
    ctx.fillRect(rng() * 512, rng() * 384, 3, 3);
  }

  // Flyer 1 - Summer/Rain notice
  ctx.fillStyle = '#fff9ec';
  ctx.fillRect(24, 24, 150, 200);
  ctx.fillStyle = '#2d82b7';
  ctx.fillRect(24, 24, 150, 44);
  ctx.fillStyle = '#fff';
  ctx.font = `800 20px ${JP_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('町内会だより', 99, 54);
  ctx.fillStyle = '#334';
  ctx.fillRect(42, 86, 114, 10);
  ctx.fillRect(42, 108, 96, 8);
  ctx.fillRect(42, 128, 108, 8);
  ctx.fillStyle = '#7ec8e3';
  ctx.fillRect(42, 152, 114, 52);

  // Flyer 2 - Festival poster
  ctx.save();
  ctx.translate(200, 30);
  ctx.rotate(0.04);
  ctx.fillStyle = '#ffeae0';
  ctx.fillRect(0, 0, 146, 196);
  ctx.fillStyle = '#e85d45';
  ctx.beginPath();
  ctx.arc(73, 72, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6ea';
  ctx.font = `900 26px ${JP_FONT}`;
  ctx.fillText('夜祭', 73, 82);
  ctx.fillStyle = '#3d2825';
  ctx.font = `700 16px ${JP_FONT}`;
  ctx.fillText('あおば公園', 73, 146);
  ctx.fillText('18:00〜21:00', 73, 172);
  ctx.restore();

  // Flyer 3 - Blue recycling chart
  ctx.fillStyle = '#eef8ff';
  ctx.fillRect(366, 28, 122, 160);
  ctx.fillStyle = '#158f74';
  ctx.fillRect(366, 28, 122, 32);
  ctx.fillStyle = '#fff';
  ctx.font = `800 16px ${JP_FONT}`;
  ctx.fillText('ゴミ収集日', 427, 50);
  ctx.fillStyle = '#5c7c8e';
  ctx.fillRect(382, 76, 90, 14);
  ctx.fillStyle = '#f29f3d';
  ctx.fillRect(382, 102, 90, 14);
  ctx.fillStyle = '#4c99cc';
  ctx.fillRect(382, 128, 90, 14);
  ctx.fillStyle = '#e26a5a';
  ctx.fillRect(382, 154, 90, 14);

  // Bottom row notes
  ctx.fillStyle = '#fff6b8';
  ctx.fillRect(40, 250, 160, 106);
  ctx.fillStyle = '#6d5c32';
  ctx.font = `800 19px ${JP_FONT}`;
  ctx.fillText('雨天注意', 120, 286);
  ctx.font = `600 14px ${JP_FONT}`;
  ctx.fillText('すべりやすいです', 120, 318);

  ctx.fillStyle = '#f0f5ff';
  ctx.fillRect(236, 248, 224, 110);
  ctx.fillStyle = '#2d4675';
  ctx.font = `800 19px ${JP_FONT}`;
  ctx.fillText('防犯パトロール中', 348, 286);
  ctx.fillStyle = '#6a7c9c';
  ctx.fillRect(262, 310, 172, 10);
  ctx.fillRect(262, 330, 134, 10);

  // Pushpins
  const pins = [
    [99, 32, '#e24943'],
    [270, 38, '#2d82b7'],
    [427, 36, '#f4b53c'],
    [120, 258, '#158f74'],
    [348, 256, '#e24943'],
  ];
  for (const [px, py, col] of pins) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  return toTex(c);
}

/**
 * Magazine rack cover grid texture.
 */
export function createMagazineRackTexture() {
  const [c, ctx] = makeCanvas(512, 384);
  ctx.fillStyle = '#f2f0eb';
  ctx.fillRect(0, 0, 512, 384);

  const covers = [
    { bg: '#2e7cb8', title: 'WEEKLY', sub: '街歩き', accent: '#ffe169' },
    { bg: '#e85d75', title: 'MODE', sub: '秋冬特集', accent: '#fff4e6' },
    { bg: '#2ca58d', title: 'RAMEN', sub: '全国名店', accent: '#ffcf56' },
    { bg: '#f28f3b', title: 'COMIC', sub: '星ノ夜', accent: '#fff9ec' },
    { bg: '#5a5f9e', title: 'CINEMA', sub: '雨の映画', accent: '#a8e6cf' },
    { bg: '#d94f3d', title: 'CAR', sub: '名車図鑑', accent: '#ffe8a3' },
    { bg: '#3e8e7e', title: 'CAFE', sub: '夜喫茶', accent: '#fbe8d3' },
    { bg: '#d97fb5', title: 'MUSIC', sub: 'シティポップ', accent: '#ffffff' },
  ];

  const cols = 4;
  const rows = 2;
  const cw = 512 / cols;
  const ch = 384 / rows;

  for (let i = 0; i < covers.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = col * cw + 8;
    const y = row * ch + 10;
    const w = cw - 16;
    const h = ch - 20;
    const cv = covers[i];

    ctx.fillStyle = cv.bg;
    drawRoundedRect(ctx, x, y, w, h, 5);
    ctx.fill();

    // Accent geometric band
    ctx.fillStyle = cv.accent;
    ctx.fillRect(x + 8, y + h * 0.45, w - 16, h * 0.24);

    // Silhouette / circle graphic
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.arc(x + w * 0.52, y + h * 0.62, w * 0.26, 0, Math.PI * 2);
    ctx.fill();

    // Title
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 18px ${JP_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(cv.title, x + w / 2, y + 28);

    ctx.fillStyle = '#202634';
    ctx.font = `800 14px ${JP_FONT}`;
    ctx.fillText(cv.sub, x + w / 2, y + h * 0.6);

    // Bottom price badge
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x + 6, y + h - 22, 42, 16);
    ctx.fillStyle = '#fff';
    ctx.font = `700 10px ${JP_FONT}`;
    ctx.fillText('¥490', x + 27, y + h - 10);
  }

  return toTex(c);
}

/**
 * Product shelf backdrop texture for dense authentic stocked konbini gondolas.
 */
export function createShelfBackTexture(seed = 11) {
  const [c, ctx] = makeCanvas(512, 512);
  const rng = createRng(seed);
  ctx.fillStyle = '#ede8de';
  ctx.fillRect(0, 0, 512, 512);

  const palette = [
    '#e45746',
    '#f5a638',
    '#2cb583',
    '#328ed4',
    '#f2dc5d',
    '#8b63c9',
    '#eb789e',
    '#f7f3eb',
    '#5e8f48',
    '#e37a3b',
  ];

  const rows = 4;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const sy = r * rowH;
    // Shelf lip + price tags
    ctx.fillStyle = '#d3cdc0';
    ctx.fillRect(0, sy + rowH - 18, 512, 18);
    ctx.fillStyle = '#219b7d';
    ctx.fillRect(0, sy + rowH - 18, 512, 5);

    let x = 8;
    while (x < 492) {
      const pw = 24 + Math.floor(rng() * 26);
      const ph = 64 + Math.floor(rng() * 34);
      const col = palette[Math.floor(rng() * palette.length)];
      ctx.fillStyle = col;
      drawRoundedRect(ctx, x, sy + rowH - 20 - ph, pw, ph, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.fillRect(x + 4, sy + rowH - 20 - ph * 0.72, pw - 8, ph * 0.28);
      // Tiny white price tag on lip
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 3, sy + rowH - 12, Math.min(pw - 6, 20), 8);
      x += pw + 4;
    }
  }
  return toTex(c, { wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping });
}

/**
 * Japanese road Stop sign (止まれ) inverted red triangle.
 */
export function createStopSignTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  ctx.beginPath();
  ctx.moveTo(16, 24);
  ctx.lineTo(240, 24);
  ctx.lineTo(128, 232);
  ctx.closePath();
  ctx.fillStyle = '#d92f2f';
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 44px ${JP_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('止まれ', 128, 92);
  ctx.font = `800 26px ${JP_FONT}`;
  ctx.fillText('STOP', 128, 136);
  return toTex(c);
}

/**
 * Street name direction plate.
 */
export function createStreetPlateTexture() {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#1e5b94';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 46px ${JP_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('あおば通り →', 256, 66);
  return toTex(c);
}

/**
 * Glowing retro alley sign lantern.
 */
export function createAlleySignTexture() {
  const [c, ctx] = makeCanvas(256, 512);
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#ffdfb0');
  bg.addColorStop(1, '#f4a95a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = '#5c331f';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 238, 494);

  ctx.fillStyle = '#3b1e14';
  ctx.font = `900 78px ${JP_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ['喫', '茶', '星'].forEach((ch, i) => ctx.fillText(ch, 128, 122 + i * 124));
  ctx.font = `700 24px ${JP_FONT}`;
  ctx.fillText('路地裏', 128, 456);
  return toTex(c);
}

/**
 * Doormat texture in front of sliding doors.
 */
export function createDoormatTexture() {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#253835';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#158f74';
  ctx.lineWidth = 14;
  ctx.strokeRect(18, 18, 476, 220);
  ctx.fillStyle = '#dceee6';
  ctx.font = `800 44px ${JP_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WELCOME', 256, 108);
  ctx.fillStyle = '#f28f4b';
  ctx.font = `700 28px ${JP_FONT}`;
  ctx.fillText('いらっしゃいませ', 256, 162);
  return toTex(c);
}

/**
 * Interior floor tiles (warm bright cream-beige ceramic).
 */
export function createInteriorFloorTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#efe5d2';
  ctx.fillRect(0, 0, 512, 512);

  const tiles = 4;
  const s = 512 / tiles;
  const rng = createRng(321);
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const shade = (rng() - 0.5) * 12;
      ctx.fillStyle = `rgb(${240 + shade}, ${228 + shade}, ${206 + shade})`;
      ctx.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
    }
  }
  ctx.strokeStyle = 'rgba(155, 138, 114, 0.45)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= tiles; i++) {
    ctx.beginPath();
    ctx.moveTo(i * s, 0);
    ctx.lineTo(i * s, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * s);
    ctx.lineTo(512, i * s);
    ctx.stroke();
  }
  return toTex(c, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [3, 3] });
}

/**
 * Interior checkout floor queue decal.
 */
export function createFloorGuideTexture() {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.clearRect(0, 0, 512, 160);
  drawRoundedRect(ctx, 16, 20, 480, 120, 26);
  ctx.fillStyle = 'rgba(21, 143, 116, 0.9)';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 38px ${JP_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('レジお待ち位置  →', 256, 82);
  return toTex(c);
}

/**
 * Exterior sidewalk paving slabs (cool damp slate-gray concrete).
 */
export function createSidewalkTileTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#5f697d';
  ctx.fillRect(0, 0, 512, 512);

  const tiles = 4;
  const s = 512 / tiles;
  const rng = createRng(515);
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const d = (rng() - 0.5) * 14;
      ctx.fillStyle = `rgb(${94 + d}, ${104 + d}, ${124 + d})`;
      ctx.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
    }
  }
  // Subtle speckles
  for (let i = 0; i < 450; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(15,20,32,0.12)';
    ctx.fillRect(rng() * 512, rng() * 512, 3, 3);
  }
  ctx.strokeStyle = '#363d4d';
  ctx.lineWidth = 4;
  for (let i = 0; i <= tiles; i++) {
    ctx.beginPath();
    ctx.moveTo(i * s, 0);
    ctx.lineTo(i * s, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * s);
    ctx.lineTo(512, i * s);
    ctx.stroke();
  }
  return toTex(c, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [6, 6] });
}

/**
 * Iconic Japanese yellow tactile paving blocks (点字ブロック).
 */
export function createTactileBlockTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#d4a62a';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#9c7818';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 250);

  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 5; x++) {
      ctx.fillStyle = '#edc142';
      ctx.beginPath();
      ctx.arc(32 + x * 48, 32 + y * 48, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ab831a';
      ctx.beginPath();
      ctx.arc(34 + x * 48, 35 + y * 48, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2cc58';
      ctx.beginPath();
      ctx.arc(31 + x * 48, 31 + y * 48, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return toTex(c, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
}

/**
 * Store exterior panel cladding texture (clean Japanese konbini tile panels).
 */
export function createStoreCladdingTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#d8dce4';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle vertical rain gradient (slightly darker near ground/top)
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, 'rgba(30, 42, 66, 0.14)');
  grad.addColorStop(0.18, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(0.84, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(1, 'rgba(25, 34, 54, 0.18)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Architectural panel seams
  ctx.strokeStyle = 'rgba(72, 84, 108, 0.35)';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  return toTex(c, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [2, 1] });
}

/**
 * Store lower cream/taupe ceramic tile wainscot.
 */
export function createWainscotTexture() {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#9aa1ae';
  ctx.fillRect(0, 0, 256, 128);
  const rows = 4;
  const cols = 4;
  const tw = 256 / cols;
  const th = 128 / rows;
  const rng = createRng(88);
  for (let r = 0; r < rows; r++) {
    const off = r % 2 === 0 ? 0 : tw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const shade = (rng() - 0.5) * 14;
      ctx.fillStyle = `rgb(${180 + shade}, ${174 + shade}, ${166 + shade})`;
      ctx.fillRect(col * tw + off + 2, r * th + 2, tw - 4, th - 4);
    }
  }
  return toTex(c, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [5, 1] });
}

/**
 * Moody weathered concrete/block wall for the adjacent alleyway building.
 */
export function createAlleyWallTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#7c8aa3';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal concrete courses (readable cool rainy anime slate!)
  const rng = createRng(404);
  for (let y = 0; y < 512; y += 64) {
    const d = (rng() - 0.5) * 14;
    ctx.fillStyle = `rgb(${120 + d}, ${134 + d}, ${158 + d})`;
    ctx.fillRect(0, y, 512, 62);
    ctx.fillStyle = 'rgba(34, 44, 66, 0.34)';
    ctx.fillRect(0, y + 62, 512, 2);
  }
  // Vertical expansion joints & gentle rain drip streaks
  for (let x = 0; x < 512; x += 128) {
    ctx.fillStyle = 'rgba(32, 42, 62, 0.3)';
    ctx.fillRect(x, 0, 3, 512);
  }
  for (let i = 0; i < 18; i++) {
    const sx = rng() * 512;
    const sw = 4 + rng() * 14;
    const sg = ctx.createLinearGradient(0, 0, 0, 120 + rng() * 260);
    sg.addColorStop(0, 'rgba(36, 48, 72, 0.28)');
    sg.addColorStop(1, 'rgba(36, 48, 72, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(sx, 0, sw, 380);
  }
  return toTex(c, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [2, 2] });
}

/**
 * Wet asphalt road surface painted with crosswalk, stop line, gutters, parking lines.
 * Covers the ENTIRE 16×16 ground footprint at world x∈[-8,8], z∈[-8,8]
 * (visible wherever sidewalk doesn't cover it!).
 */
export function createRoadBaseTexture() {
  const [c, ctx] = makeCanvas(2048, 2048);
  const s = 2048;
  const worldToPx = (v) => ((v + 8) / 16) * s;
  const lenToPx = (v) => (v / 16) * s;

  // Base cool dark-slate wet asphalt
  ctx.fillStyle = '#252c3b';
  ctx.fillRect(0, 0, s, s);

  // Subtle asphalt grain + tire wear paths
  const rng = createRng(1984);
  for (let i = 0; i < 12000; i++) {
    const gx = rng() * s;
    const gy = rng() * s;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(180,198,225,0.045)' : 'rgba(10,14,24,0.09)';
    ctx.fillRect(gx, gy, 3, 3);
  }

  // Slight darker drainage shadow hugging curbs (South z=4.3, East x=4.3)
  ctx.fillStyle = 'rgba(10, 14, 24, 0.38)';
  ctx.fillRect(0, worldToPx(4.25), worldToPx(4.4), lenToPx(0.45));
  ctx.fillRect(worldToPx(4.25), 0, lenToPx(0.45), worldToPx(4.4));

  // Road subtle center dashes (South road z ≈ 6.15, East road x ≈ 6.15)
  ctx.fillStyle = 'rgba(220, 226, 232, 0.52)';
  for (let x = -7.6; x < 1.8; x += 2.0) {
    ctx.fillRect(worldToPx(x), worldToPx(6.15), lenToPx(1.05), lenToPx(0.11));
  }
  for (let z = -7.6; z < 1.2; z += 2.0) {
    ctx.fillRect(worldToPx(6.15), worldToPx(z), lenToPx(0.11), lenToPx(1.05));
  }

  // Subtle yellow edge gutter line near curb
  ctx.fillStyle = 'rgba(222, 182, 72, 0.42)';
  ctx.fillRect(0, worldToPx(4.42), worldToPx(2.3), lenToPx(0.08));
  ctx.fillRect(worldToPx(4.42), 0, lenToPx(0.08), worldToPx(2.2));

  // South Road Crosswalk (crossing z: 4.55..7.65, x: 2.75..4.15)
  const drawStripe = (x, z, w, d) => {
    ctx.fillStyle = 'rgba(232, 237, 244, 0.86)';
    ctx.fillRect(worldToPx(x), worldToPx(z), lenToPx(w), lenToPx(d));
    // Subtle worn cracks
    ctx.fillStyle = 'rgba(32, 39, 54, 0.16)';
    ctx.fillRect(worldToPx(x + w * 0.2), worldToPx(z), lenToPx(w * 0.08), lenToPx(d));
  };

  for (let i = 0; i < 6; i++) {
    drawStripe(2.65, 4.62 + i * 0.52, 1.48, 0.30);
  }
  // White stop line west of south crosswalk
  ctx.fillStyle = 'rgba(232, 237, 244, 0.78)';
  ctx.fillRect(worldToPx(1.92), worldToPx(4.5), lenToPx(0.16), lenToPx(3.25));

  // East Road Crosswalk (crossing x: 4.62..7.65, z: 2.45..3.95)
  for (let i = 0; i < 5; i++) {
    drawStripe(4.65 + i * 0.58, 2.42, 0.34, 1.45);
  }
  // Stop line north of east crosswalk
  ctx.fillStyle = 'rgba(232, 237, 244, 0.78)';
  ctx.fillRect(worldToPx(4.5), worldToPx(1.76), lenToPx(3.25), lenToPx(0.16));

  // Subtle wet road parking apron on west-front (x: -7.55..-4.15, z: 0.95..4.25)
  // Painted crisp white stall border & subtle Japanese 'P' stencil
  ctx.fillStyle = '#333b4d';
  ctx.fillRect(worldToPx(-7.65), worldToPx(0.85), lenToPx(3.6), lenToPx(3.6));

  // White parking bay box
  ctx.strokeStyle = 'rgba(236, 240, 246, 0.85)';
  ctx.lineWidth = lenToPx(0.1);
  ctx.beginPath();
  ctx.moveTo(worldToPx(-7.2), worldToPx(4.15));
  ctx.lineTo(worldToPx(-7.2), worldToPx(1.05));
  ctx.lineTo(worldToPx(-4.55), worldToPx(1.05));
  ctx.lineTo(worldToPx(-4.55), worldToPx(4.15));
  ctx.stroke();

  // P stencil
  ctx.save();
  ctx.fillStyle = 'rgba(236, 240, 246, 0.55)';
  ctx.font = `900 ${lenToPx(1.1)}px ${JP_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('P', worldToPx(-5.88), worldToPx(2.8));
  ctx.font = `800 ${lenToPx(0.45)}px ${JP_FONT}`;
  ctx.fillText('軽', worldToPx(-5.88), worldToPx(3.68));
  ctx.restore();

  // Curb-edge manhole cover on east road
  const mx = worldToPx(5.35);
  const mz = worldToPx(-1.9);
  const mr = lenToPx(0.38);
  ctx.fillStyle = '#3a4252';
  ctx.beginPath();
  ctx.arc(mx, mz, mr, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e2432';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(130,145,170,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mx, mz, mr * 0.65, 0, Math.PI * 2);
  ctx.stroke();

  const tex = toTex(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * POS Register mini screen texture.
 */
export function createPosScreenTexture() {
  const [c, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#183645';
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = '#20a085';
  ctx.fillRect(10, 10, 236, 34);
  ctx.fillStyle = '#fff';
  ctx.font = `800 20px ${JP_FONT}`;
  ctx.fillText('お会計', 18, 34);
  ctx.fillStyle = '#0e1d26';
  ctx.fillRect(10, 56, 146, 94);
  ctx.fillStyle = '#7affba';
  ctx.font = `700 32px monospace`;
  ctx.fillText('¥648', 22, 114);
  ctx.fillStyle = '#f28b40';
  ctx.fillRect(168, 56, 78, 42);
  ctx.fillStyle = '#4aa8e0';
  ctx.fillRect(168, 108, 78, 42);
  return toTex(c);
}

/**
 * ATM kiosk screen texture.
 */
export function createAtmScreenTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#1d7db8';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#e8f7ff';
  ctx.fillRect(18, 22, 220, 44);
  ctx.fillStyle = '#125a8c';
  ctx.font = `900 28px ${JP_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('BANK ATM', 128, 54);
  ctx.fillStyle = '#ffdf6b';
  drawRoundedRect(ctx, 26, 86, 204, 62, 10);
  ctx.fill();
  ctx.fillStyle = '#1d4f73';
  ctx.font = `800 24px ${JP_FONT}`;
  ctx.fillText('お引出し', 128, 126);
  ctx.fillStyle = '#70d6ff';
  drawRoundedRect(ctx, 26, 164, 204, 62, 10);
  ctx.fill();
  ctx.fillStyle = '#0f3f5e';
  ctx.fillText('お預入れ', 128, 204);
  return toTex(c);
}

/**
 * Staff door placard.
 */
export function createStaffDoorSignTexture() {
  const [c, ctx] = makeCanvas(256, 96);
  ctx.fillStyle = '#e7e2d8';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#3e4a5c';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = '#2c3645';
  ctx.font = `900 26px ${JP_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('STAFF ONLY', 128, 40);
  ctx.fillStyle = '#b93f24';
  ctx.font = `700 18px ${JP_FONT}`;
  ctx.fillText('関係者以外立入禁止', 128, 70);
  return toTex(c);
}

/**
 * Small hot snack / cafe / oden sign tags inside store.
 */
export function createMiniTagTexture(text, bg, fg = '#fff') {
  const [c, ctx] = makeCanvas(256, 96);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 84);
  ctx.fillStyle = fg;
  ctx.font = `900 40px ${JP_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 50);
  return toTex(c);
}

/**
 * Concrete block wall (ブロック塀) texture for rear boundary wall.
 */
export function createBlockWallTexture() {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#606878';
  ctx.fillRect(0, 0, 512, 256);
  const rows = 4;
  const cols = 4;
  const bw = 512 / cols;
  const bh = 256 / rows;
  const rng = createRng(606);
  for (let r = 0; r < rows; r++) {
    const off = r % 2 === 0 ? 0 : bw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const d = (rng() - 0.5) * 14;
      ctx.fillStyle = `rgb(${102 + d}, ${110 + d}, ${124 + d})`;
      ctx.fillRect(col * bw + off + 3, r * bh + 3, bw - 6, bh - 6);
    }
  }
  // Subtle dampness gradient near bottom
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(20, 26, 38, 0.22)');
  g.addColorStop(0.5, 'rgba(20, 26, 38, 0)');
  g.addColorStop(1, 'rgba(15, 22, 32, 0.34)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  return toTex(c, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [3, 1] });
}
