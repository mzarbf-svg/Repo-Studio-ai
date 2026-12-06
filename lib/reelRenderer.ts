import type {
  Chapter01Hook,
  Chapter02Reveal,
  Chapter03Step1,
  Chapter04Step2,
  Chapter05Step3,
  Chapter06Sach,
  Chapter07Cta,
  HeadlineParts,
  IllustrationMotif,
  ReelChapter,
  ReelPlan,
} from './types';
import { buildKaraokeChunks, getActiveKaraokeState } from './karaoke';

export const REEL_WIDTH = 1080;
export const REEL_HEIGHT = 1920;

const COLORS = {
  bg: '#DDDAD6',
  ink: '#141414',
  red: '#E52A1A',
  white: '#FFFFFF',
  muted: '#8A8680',
  greyText: '#9A9A9A',
  emptyBlock: '#E2DFDB',
  green: '#189838',
  greenSoft: '#E8F7EC',
  blue: '#5898D8',
  blueSoft: '#EBF3FC',
  creamTile: '#F7EFE2',
};

const FONT_SANS = '"Archivo", "Plus Jakarta Sans", sans-serif';
const FONT_SERIF = '"Playfair Display", Georgia, serif';
const FONT_MONO = '"JetBrains Mono", monospace';

function clamp(v: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t: number): number {
  const p = clamp(t);
  return 1 - Math.pow(1 - p, 3);
}

function easeOutBack(t: number): number {
  const p = clamp(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawHardCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  borderColor = COLORS.ink,
  shadowColor = COLORS.ink,
  borderWidth = 4,
  shadowOffset = 10,
  fillColor = COLORS.white
) {
  ctx.save();
  // Hard offset shadow
  ctx.fillStyle = shadowColor;
  roundRectPath(ctx, x + shadowOffset, y + shadowOffset, w, h, radius);
  ctx.fill();

  // Main card surface
  ctx.fillStyle = fillColor;
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fill();

  ctx.lineWidth = borderWidth;
  ctx.strokeStyle = borderColor;
  ctx.stroke();
  ctx.restore();
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fillColor: string,
  borderColor?: string,
  borderWidth = 3,
  shadowOffset = 0
) {
  ctx.save();
  if (shadowOffset > 0) {
    ctx.fillStyle = COLORS.ink;
    roundRectPath(ctx, x + shadowOffset, y + shadowOffset, w, h, h / 2);
    ctx.fill();
  }
  ctx.fillStyle = fillColor;
  roundRectPath(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (borderColor) {
    ctx.lineWidth = borderWidth;
    ctx.strokeStyle = borderColor;
    ctx.stroke();
  }
  ctx.restore();
}

function drawAngledStamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  angleDeg: number,
  scale: number,
  color = COLORS.red,
  bgColor = 'rgba(255,255,255,0.92)'
) {
  if (scale <= 0.02) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.scale(scale, scale);

  ctx.font = `700 26px ${FONT_MONO}`;
  const metrics = ctx.measureText(text);
  const padX = 24;
  const w = metrics.width + padX * 2;
  const h = 54;

  ctx.fillStyle = bgColor;
  roundRectPath(ctx, -w / 2, -h / 2, w, h, 10);
  ctx.fill();

  ctx.lineWidth = 4;
  ctx.strokeStyle = color;
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

function drawCursor(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 34);
  ctx.lineTo(9, 25);
  ctx.lineTo(17, 40);
  ctx.lineTo(23, 37);
  ctx.lineTo(15, 22);
  ctx.lineTo(27, 22);
  ctx.closePath();
  ctx.fillStyle = COLORS.white;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.ink;
  ctx.stroke();
  ctx.restore();
}

/**
 * Reused vector illustration motif rendered identically across tiles
 * to visually prove "one consistent look" per the skill specification.
 */
export function drawMotifIllustration(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  motif: IllustrationMotif,
  blurPx = 0
) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 12);
  ctx.clip();

  if (blurPx > 0) {
    ctx.filter = `blur(${blurPx}px)`;
  }

  // Sky / backdrop
  ctx.fillStyle = COLORS.creamTile;
  ctx.fillRect(x, y, w, h);

  // Subtle sun / moon orb
  ctx.fillStyle = '#E58E26';
  ctx.beginPath();
  ctx.arc(x + w * 0.78, y + h * 0.24, Math.min(w, h) * 0.11, 0, Math.PI * 2);
  ctx.fill();

  if (motif === 'quran-manuscript') {
    // Warm architectural arch + open illuminated manuscript + gentle geometric motif
    ctx.fillStyle = '#D6E4EC';
    ctx.fillRect(x, y + h * 0.65, w, h * 0.35);

    // Arch silhouette
    ctx.fillStyle = '#2B5B78';
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + h * 0.52, w * 0.28, Math.PI, 0);
    ctx.lineTo(x + w * 0.78, y + h * 0.78);
    ctx.lineTo(x + w * 0.22, y + h * 0.78);
    ctx.closePath();
    ctx.fill();

    // Open book / Mushaf in foreground
    const bx = x + w * 0.24;
    const by = y + h * 0.44;
    const bw = w * 0.52;
    const bh = h * 0.34;
    ctx.fillStyle = COLORS.white;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = Math.max(2, w * 0.018);

    // Left page
    roundRectPath(ctx, bx, by, bw / 2, bh, 4);
    ctx.fill();
    ctx.stroke();
    // Right page
    roundRectPath(ctx, bx + bw / 2, by, bw / 2, bh, 4);
    ctx.fill();
    ctx.stroke();

    // Gold/red text lines inside pages
    ctx.fillStyle = COLORS.red;
    for (let i = 0; i < 3; i++) {
      const ly = by + bh * (0.28 + i * 0.22);
      ctx.fillRect(bx + bw * 0.08, ly, bw * 0.32, Math.max(2, h * 0.025));
      ctx.fillRect(bx + bw * 0.58, ly, bw * 0.32, Math.max(2, h * 0.025));
    }
  } else if (motif === 'audio-studio') {
    // Soundwave peaks + mic capsule
    ctx.fillStyle = '#4A81A8';
    ctx.fillRect(x, y + h * 0.72, w, h * 0.28);
    const bars = 7;
    const barW = (w * 0.6) / (bars * 1.6);
    const startX = x + w * 0.2;
    const heights = [0.24, 0.44, 0.32, 0.54, 0.38, 0.46, 0.22];
    for (let i = 0; i < bars; i++) {
      const bh = h * heights[i];
      const bx = startX + i * barW * 1.6;
      const by = y + h * 0.54 - bh / 2;
      ctx.fillStyle = i === 3 ? COLORS.red : '#254C69';
      roundRectPath(ctx, bx, by, barW, bh, barW / 2);
      ctx.fill();
    }
  } else if (motif === 'code-pipeline') {
    // Geometric blocks & pipeline nodes
    ctx.fillStyle = '#DCE6EE';
    ctx.fillRect(x, y + h * 0.7, w, h * 0.3);
    const nodes = [0.22, 0.5, 0.78];
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = Math.max(2, w * 0.015);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.22, y + h * 0.5);
    ctx.lineTo(x + w * 0.78, y + h * 0.5);
    ctx.stroke();

    nodes.forEach((nx, idx) => {
      const cx = x + w * nx;
      const cy = y + h * 0.5;
      const r = Math.min(w, h) * 0.12;
      ctx.fillStyle = idx === 1 ? COLORS.red : '#4A81A8';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  } else if (motif === 'data-grid') {
    // Clean bar chart mountains
    ctx.fillStyle = '#DCE6EE';
    ctx.fillRect(x, y + h * 0.74, w, h * 0.26);
    const cols = [0.28, 0.48, 0.66, 0.42];
    cols.forEach((ch, idx) => {
      const bw = w * 0.13;
      const bx = x + w * (0.16 + idx * 0.18);
      const bh = h * ch;
      const by = y + h * 0.74 - bh;
      ctx.fillStyle = idx === 2 ? COLORS.red : '#4A81A8';
      roundRectPath(ctx, bx, by, bw, bh, 4);
      ctx.fill();
    });
  } else {
    // Classic robot-peak from reference
    ctx.fillStyle = '#E8D8BE';
    ctx.fillRect(x, y + h * 0.76, w, h * 0.24);

    // Back mountain (blue)
    ctx.fillStyle = '#4A81A8';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.08, y + h * 0.76);
    ctx.lineTo(x + w * 0.44, y + h * 0.28);
    ctx.lineTo(x + w * 0.76, y + h * 0.76);
    ctx.closePath();
    ctx.fill();

    // Front mountain (red)
    ctx.fillStyle = '#C93B2B';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.42, y + h * 0.76);
    ctx.lineTo(x + w * 0.72, y + h * 0.34);
    ctx.lineTo(x + w * 0.96, y + h * 0.76);
    ctx.closePath();
    ctx.fill();

    // Small cute robot box
    const rx = x + w * 0.24;
    const ry = y + h * 0.56;
    const rw = w * 0.18;
    const rh = h * 0.18;
    ctx.fillStyle = COLORS.white;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = Math.max(1.5, w * 0.015);
    roundRectPath(ctx, rx, ry, rw, rh, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.arc(rx + rw * 0.35, ry + rh * 0.45, Math.max(1.5, rw * 0.12), 0, Math.PI * 2);
    ctx.arc(rx + rw * 0.65, ry + rh * 0.45, Math.max(1.5, rw * 0.12), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.filter = 'none';
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = COLORS.ink;
  roundRectPath(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.restore();
}

function drawHeadline(
  ctx: CanvasRenderingContext2D,
  headline: HeadlineParts,
  centerY: number,
  maxWidth = 900
) {
  ctx.save();
  const tokens: { text: string; isEmph: boolean }[] = [];

  for (const w of headline.before.trim().split(/\s+/).filter(Boolean)) {
    tokens.push({ text: w, isEmph: false });
  }
  if (headline.emphasis.trim()) {
    tokens.push({ text: headline.emphasis.trim(), isEmph: true });
  }
  for (const w of headline.after.trim().split(/\s+/).filter(Boolean)) {
    tokens.push({ text: w, isEmph: false });
  }

  const fontSize = tokens.length > 9 ? 54 : 62;
  const emphSize = fontSize + 6;
  const spaceW = 16;

  const measureToken = (t: { text: string; isEmph: boolean }) => {
    ctx.font = t.isEmph
      ? `italic 700 ${emphSize}px ${FONT_SERIF}`
      : `800 ${fontSize}px ${FONT_SANS}`;
    return ctx.measureText(t.text).width;
  };

  // Word-wrap into lines
  const lines: { text: string; isEmph: boolean; width: number }[][] = [];
  let currentLine: { text: string; isEmph: boolean; width: number }[] = [];
  let currentW = 0;

  for (const tok of tokens) {
    const w = measureToken(tok);
    const added = currentLine.length > 0 ? spaceW + w : w;
    if (currentW + added > maxWidth && currentLine.length > 0) {
      lines.push(currentLine);
      currentLine = [{ ...tok, width: w }];
      currentW = w;
    } else {
      currentLine.push({ ...tok, width: w });
      currentW += added;
    }
  }
  if (currentLine.length > 0) lines.push(currentLine);

  const lineHeight = fontSize * 1.24;
  const totalH = lines.length * lineHeight;
  let y = centerY - totalH / 2 + lineHeight * 0.55;

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  for (const line of lines) {
    const lineW =
      line.reduce((acc, item) => acc + item.width, 0) +
      Math.max(0, line.length - 1) * spaceW;
    let x = (REEL_WIDTH - lineW) / 2;

    for (const item of line) {
      if (item.isEmph) {
        ctx.font = `italic 700 ${emphSize}px ${FONT_SERIF}`;
        ctx.fillStyle = COLORS.red;
      } else {
        ctx.font = `800 ${fontSize}px ${FONT_SANS}`;
        ctx.fillStyle = COLORS.ink;
      }
      ctx.fillText(item.text, x, y);
      x += item.width + spaceW;
    }
    y += lineHeight;
  }
  ctx.restore();
}

function drawStepPill(
  ctx: CanvasRenderingContext2D,
  stepLabel: string,
  stepTitle: string,
  centerY: number
) {
  ctx.save();
  ctx.font = `800 28px ${FONT_SANS}`;
  const w1 = ctx.measureText(stepLabel).width;
  const w2 = ctx.measureText(stepTitle).width;
  const gap = 18;
  const totalW = Math.min(920, w1 + gap + w2 + 64);
  const h = 66;
  const x = (REEL_WIDTH - totalW) / 2;
  const y = centerY - h / 2;

  drawPill(ctx, x, y, totalW, h, COLORS.ink);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const startX = (REEL_WIDTH - (w1 + gap + w2)) / 2;
  ctx.fillStyle = COLORS.red;
  ctx.fillText(stepLabel, startX, centerY + 1);
  ctx.fillStyle = COLORS.white;
  ctx.fillText(stepTitle, startX + w1 + gap, centerY + 1);
  ctx.restore();
}

function drawBackgroundAndChrome(
  ctx: CanvasRenderingContext2D,
  chapter: ReelChapter,
  chapterIndex: number,
  globalProgress: number
) {
  // Base warm-grey
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, REEL_WIDTH, REEL_HEIGHT);

  // Soft vignette toward edges and bottom
  const grad = ctx.createRadialGradient(
    REEL_WIDTH * 0.5,
    REEL_HEIGHT * 0.42,
    REEL_WIDTH * 0.28,
    REEL_WIDTH * 0.5,
    REEL_HEIGHT * 0.5,
    REEL_HEIGHT * 0.72
  );
  grad.addColorStop(0, 'rgba(221,218,214,0)');
  grad.addColorStop(1, 'rgba(130,126,120,0.28)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, REEL_WIDTH, REEL_HEIGHT);

  // Fine dark dotted grid
  ctx.fillStyle = 'rgba(20,20,20,0.16)';
  const step = 32;
  for (let gx = 24; gx < REEL_WIDTH; gx += step) {
    for (let gy = 28; gy < REEL_HEIGHT; gy += step) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Top progress bar
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(0, 0, REEL_WIDTH * clamp(globalProgress), 8);

  // Top-left mono section label
  ctx.save();
  ctx.font = `500 23px ${FONT_MONO}`;
  ctx.fillStyle = '#52504D';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(chapter.chromeLabel, 52, 68);

  // Top-right 7-dot progress tracker
  const dotsTotal = 7;
  let dx = REEL_WIDTH - 52;
  const dy = 68;
  for (let i = dotsTotal - 1; i >= 0; i--) {
    const isCurrent = i === chapterIndex;
    const isPast = i < chapterIndex;
    const w = isCurrent ? 34 : 12;
    const h = 12;
    dx -= w;
    ctx.fillStyle = isCurrent || isPast ? COLORS.red : '#B8B4AE';
    roundRectPath(ctx, dx, dy - h / 2, w, h, h / 2);
    ctx.fill();
    dx -= 10;
  }
  ctx.restore();
}

function drawKaraokePill(
  ctx: CanvasRenderingContext2D,
  voiceoverText: string,
  chapterProgress: number
) {
  const chunks = buildKaraokeChunks(voiceoverText, 3);
  const state = getActiveKaraokeState(chunks, chapterProgress);
  if (!state) return;

  const { chunk, activeWordIdxInChunk } = state;
  ctx.save();
  ctx.font = `800 42px ${FONT_SANS}`;
  const spaceW = 14;

  const measured = chunk.words.map((w) => ({
    text: w.text,
    width: ctx.measureText(w.text).width,
  }));
  const contentW =
    measured.reduce((a, b) => a + b.width, 0) + Math.max(0, measured.length - 1) * spaceW;

  const pillW = Math.min(940, Math.max(260, contentW + 76));
  const pillH = 92;
  const pillX = (REEL_WIDTH - pillW) / 2;
  const pillY = 1605;

  drawHardCard(ctx, pillX, pillY, pillW, pillH, 26, COLORS.ink, COLORS.ink, 4, 8, COLORS.white);

  let wx = (REEL_WIDTH - contentW) / 2;
  const wy = pillY + pillH / 2 + 2;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  measured.forEach((word, idx) => {
    if (idx < activeWordIdxInChunk) {
      ctx.fillStyle = COLORS.ink;
    } else if (idx === activeWordIdxInChunk) {
      ctx.fillStyle = COLORS.red;
    } else {
      ctx.fillStyle = COLORS.greyText;
    }
    ctx.fillText(word.text, wx, wy);
    wx += word.width + spaceW;
  });

  ctx.restore();
}

function drawChapter01(
  ctx: CanvasRenderingContext2D,
  ch: Chapter01Hook,
  p: number,
  motif: IllustrationMotif
) {
  drawHeadline(ctx, ch.headline, 360);

  const cardX = 80;
  const cardY = 550;
  const cardW = 920;
  const cardH = 560;
  const slideOffset = (1 - easeOutCubic(p * 4)) * 32;

  ctx.save();
  ctx.translate(0, slideOffset);
  drawHardCard(ctx, cardX, cardY, cardW, cardH, 26);

  // Browser top bar
  const barY = cardY + 38;
  const dotColors = [COLORS.red, '#F59E0B', COLORS.green];
  dotColors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(cardX + 38 + i * 26, barY, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(ch.browserHost, cardX + 128, barY + 1);

  // Red AUTO MODE pill
  ctx.font = `700 18px ${FONT_MONO}`;
  const pillText = ch.autoModeLabel;
  const pillW = ctx.measureText(pillText).width + 34;
  drawPill(ctx, cardX + cardW - pillW - 28, barY - 19, pillW, 38, COLORS.red);
  ctx.fillStyle = COLORS.white;
  ctx.textAlign = 'center';
  ctx.fillText(pillText, cardX + cardW - pillW / 2 - 28, barY + 1);

  // Divider
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cardX, cardY + 78);
  ctx.lineTo(cardX + cardW, cardY + 78);
  ctx.stroke();

  // 2x3 tiles
  const gridPadX = 32;
  const gridTop = cardY + 106;
  const gap = 20;
  const tileW = (cardW - gridPadX * 2 - gap * 2) / 3;
  const tileH = 198;

  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const tx = cardX + gridPadX + col * (tileW + gap);
    const ty = gridTop + row * (tileH + gap);

    ctx.fillStyle = '#FAFAFA';
    roundRectPath(ctx, tx, ty, tileW, tileH, 16);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#D4D0CA';
    ctx.stroke();

    const threshold = 0.1 + i * 0.11;
    if (p > threshold) {
      drawMotifIllustration(ctx, tx + 10, ty + 10, tileW - 20, tileH - 20, motif);
      // Small green check badge
      ctx.fillStyle = COLORS.green;
      ctx.beginPath();
      ctx.arc(tx + tileW - 24, ty + tileH - 24, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.white;
      ctx.font = `700 16px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText('✓', tx + tileW - 24, ty + tileH - 23);
    } else {
      ctx.fillStyle = COLORS.muted;
      ctx.font = `500 18px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText(ch.tileLabel, tx + tileW / 2, ty + tileH * 0.45);
      // Progress track
      const barW = tileW * 0.68;
      ctx.fillStyle = COLORS.emptyBlock;
      roundRectPath(ctx, tx + (tileW - barW) / 2, ty + tileH * 0.62, barW, 10, 5);
      ctx.fill();
      ctx.fillStyle = COLORS.blue;
      const fillRatio = clamp(p / Math.max(0.05, threshold));
      roundRectPath(ctx, tx + (tileW - barW) / 2, ty + tileH * 0.62, barW * fillRatio, 10, 5);
      ctx.fill();
    }
  }

  // Mock cursor moving smoothly
  const cursorX = cardX + 260 + p * 360;
  const cursorY = cardY + 420 - Math.sin(p * Math.PI) * 110;
  drawCursor(ctx, cursorX, cursorY);

  // Red angled stamp
  const stampScale = easeOutBack((p - 0.35) * 4);
  drawAngledStamp(ctx, cardX + cardW / 2, cardY + cardH - 36, ch.stampText, -4, stampScale);

  ctx.restore();
}

function drawChapter02(
  ctx: CanvasRenderingContext2D,
  ch: Chapter02Reveal,
  p: number,
  plan: ReelPlan
) {
  drawHeadline(ctx, ch.headline, 355);

  const cardX = 80;
  const cardY = 535;
  const cardW = 920;
  const cardH = 440;
  drawHardCard(ctx, cardX, cardY, cardW, cardH, 26);

  // Repo icon box
  const iconX = cardX + 42;
  const iconY = cardY + 46;
  ctx.fillStyle = COLORS.white;
  roundRectPath(ctx, iconX, iconY, 76, 76, 16);
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = COLORS.ink;
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.strokeRect(iconX + 20, iconY + 20, 36, 36);

  // Owner + Repo name
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `500 24px ${FONT_MONO}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(`${plan.owner} /`, iconX + 98, iconY + 18);

  ctx.font = `800 50px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.ink;
  const maxRepoW = cardW - 390;
  ctx.fillText(plan.repoName, iconX + 98, iconY + 62, maxRepoW);

  // Green FREE REPO pill (only if open source)
  if (ch.showFreeRepoPill) {
    ctx.font = `700 21px ${FONT_MONO}`;
    const pillW = ctx.measureText(ch.freePillLabel).width + 38;
    drawPill(ctx, cardX + cardW - pillW - 38, iconY + 6, pillW, 46, COLORS.green);
    ctx.fillStyle = COLORS.white;
    ctx.textAlign = 'center';
    ctx.fillText(ch.freePillLabel, cardX + cardW - pillW / 2 - 38, iconY + 30);
  }

  // Summary
  ctx.textAlign = 'left';
  ctx.font = `500 26px ${FONT_SANS}`;
  ctx.fillStyle = '#333333';
  const words = ch.cardSummary.split(/\s+/);
  let line1 = '';
  let line2 = '';
  for (const w of words) {
    if ((line1 + ' ' + w).length < 56) {
      line1 = line1 ? `${line1} ${w}` : w;
    } else if ((line2 + ' ' + w).length < 58) {
      line2 = line2 ? `${line2} ${w}` : w;
    }
  }
  ctx.fillText(line1, cardX + 42, cardY + 178);
  if (line2) ctx.fillText(line2, cardX + 42, cardY + 216);

  // Divider
  ctx.strokeStyle = '#DCD8D2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + 42, cardY + 276);
  ctx.lineTo(cardX + cardW - 42, cardY + 276);
  ctx.stroke();

  // Animated stars counter + forks + feature pill
  const starProgress = easeOutCubic(p * 1.9);
  const currentStars = Math.round(plan.stars * starProgress);
  const statsY = cardY + 346;

  ctx.font = `700 50px ${FONT_SANS}`;
  ctx.fillStyle = '#F59E0B';
  ctx.fillText('★', cardX + 42, statsY);

  ctx.fillStyle = COLORS.ink;
  ctx.fillText(String(currentStars), cardX + 94, statsY);
  const starNumW = ctx.measureText(String(currentStars)).width;

  ctx.font = `500 24px ${FONT_MONO}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('stars', cardX + 108 + starNumW, statsY + 6);

  // Forks pill
  const forksLabel = `⑂ ${plan.forks} forks`;
  ctx.font = `600 22px ${FONT_MONO}`;
  const forksW = ctx.measureText(forksLabel).width + 36;
  const forksX = Math.max(cardX + 330, cardX + 200 + starNumW);
  drawPill(ctx, forksX, statsY - 24, forksW, 48, '#F6F5F3', COLORS.ink, 2.5);
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'center';
  ctx.fillText(forksLabel, forksX + forksW / 2, statsY + 1);

  // Feature pill
  const featW = Math.min(310, ctx.measureText(ch.featurePill).width + 38);
  const featX = forksX + forksW + 18;
  if (featX + featW < cardX + cardW - 24) {
    drawPill(ctx, featX, statsY - 24, featW, 48, '#F6F5F3', COLORS.ink, 2.5);
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(ch.featurePill, featX + featW / 2, statsY + 1, featW - 20);
  }

  // Black pill below card: [TOOL] -> [OUTCOME]
  if (p > 0.25) {
    const scale = easeOutCubic((p - 0.25) * 3.5);
    ctx.save();
    ctx.globalAlpha = scale;
    ctx.font = `700 28px ${FONT_MONO}`;
    const outcomeW = Math.min(860, ctx.measureText(ch.toolOutcomePill).width + 76);
    const pillX = (REEL_WIDTH - outcomeW) / 2;
    const pillY = cardY + cardH + 46;
    drawPill(ctx, pillX, pillY, outcomeW, 64, COLORS.ink);
    ctx.fillStyle = COLORS.white;
    ctx.textAlign = 'center';
    ctx.fillText(ch.toolOutcomePill, REEL_WIDTH / 2, pillY + 33, outcomeW - 36);
    ctx.restore();
  }

  // Small angled negative stamps
  const stamps = ch.negativeStamps.slice(0, 3);
  const stampY = cardY + cardH + 165;
  const spacing = 290;
  const startX = REEL_WIDTH / 2 - ((stamps.length - 1) * spacing) / 2;
  stamps.forEach((st, idx) => {
    const sp = easeOutBack((p - (0.42 + idx * 0.14)) * 4.5);
    drawAngledStamp(ctx, startX + idx * spacing, stampY, st, idx % 2 === 0 ? -3 : 3, sp);
  });
}

function drawChapter03(ctx: CanvasRenderingContext2D, ch: Chapter03Step1, p: number) {
  drawStepPill(ctx, ch.stepNumberLabel, ch.stepTitle, 355);

  const cardX = 80;
  const cardY = 475;
  const cardW = 920;
  const cardH = 620;
  drawHardCard(ctx, cardX, cardY, cardW, cardH, 26);

  // Header inside chat card
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.arc(cardX + 54, cardY + 52, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.white;
  ctx.font = `700 18px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ai', cardX + 54, cardY + 53);

  ctx.textAlign = 'left';
  ctx.font = `800 28px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(ch.chatAppName, cardX + 92, cardY + 53);

  ctx.textAlign = 'right';
  ctx.font = `500 21px ${FONT_MONO}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(ch.chatSessionTag, cardX + cardW - 38, cardY + 53);

  ctx.strokeStyle = '#E0DCD6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX, cardY + 98);
  ctx.lineTo(cardX + cardW, cardY + 98);
  ctx.stroke();

  // Blue bubble with link
  ctx.font = `700 24px ${FONT_MONO}`;
  const bubbleW = Math.min(680, ctx.measureText(ch.linkBubble).width + 58);
  const bubbleX = cardX + cardW - bubbleW - 34;
  const bubbleY = cardY + 124;
  drawHardCard(ctx, bubbleX, bubbleY, bubbleW, 64, 16, COLORS.ink, COLORS.ink, 3, 5, COLORS.blue);
  ctx.fillStyle = COLORS.white;
  ctx.textAlign = 'center';
  ctx.fillText(ch.linkBubble, bubbleX + bubbleW / 2, bubbleY + 33, bubbleW - 28);

  // Setup header
  ctx.textAlign = 'left';
  ctx.font = `600 21px ${FONT_MONO}`;
  ctx.fillStyle = '#555555';
  ctx.fillText(ch.setupHeader, cardX + 38, cardY + 236);

  // Checklist items
  const items = ch.checklistItems.slice(0, 4);
  items.forEach((item, idx) => {
    const threshold = 0.22 + idx * 0.16;
    const alpha = clamp((p - threshold) * 4);
    if (alpha <= 0) return;

    ctx.save();
    ctx.globalAlpha = alpha;
    const ry = cardY + 272 + idx * 78;
    roundRectPath(ctx, cardX + 36, ry, cardW - 72, 62, 14);
    ctx.fillStyle = '#FAF9F7';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#CFCBC4';
    ctx.stroke();

    // Green tick circle
    ctx.fillStyle = COLORS.green;
    ctx.beginPath();
    ctx.arc(cardX + 74, ry + 31, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.white;
    ctx.font = `800 18px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('✓', cardX + 74, ry + 32);

    ctx.textAlign = 'left';
    ctx.font = `600 24px ${FONT_SANS}`;
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(item, cardX + 108, ry + 32, cardW - 170);
    ctx.restore();
  });

  // Stamp on right
  const stampScale = easeOutBack((p - 0.62) * 4);
  drawAngledStamp(ctx, cardX + cardW - 240, cardY + cardH - 120, ch.stampText, -4, stampScale);
}

function drawChapter04(
  ctx: CanvasRenderingContext2D,
  ch: Chapter04Step2,
  p: number,
  motif: IllustrationMotif
) {
  drawStepPill(ctx, ch.stepNumberLabel, ch.stepTitle, 325);

  // Top input box card
  const inX = 80;
  const inY = 415;
  const inW = 920;
  const inH = 165;
  drawHardCard(ctx, inX, inY, inW, inH, 24);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `600 20px ${FONT_MONO}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(ch.inputLabel, inX + 34, inY + 42);

  // Input field + BHEJO button
  const fieldX = inX + 34;
  const fieldY = inY + 72;
  const btnW = 170;
  const fieldW = inW - 68 - btnW - 18;
  roundRectPath(ctx, fieldX, fieldY, fieldW, 64, 14);
  ctx.fillStyle = '#F7F5F2';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = COLORS.ink;
  ctx.stroke();

  const typeRatio = clamp(p * 3.2);
  const visibleChars = Math.floor(ch.typedExample.length * typeRatio);
  const shownText = ch.typedExample.slice(0, visibleChars);
  ctx.font = `600 26px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(shownText + (typeRatio < 1 ? '|' : ''), fieldX + 22, fieldY + 33, fieldW - 44);

  // Red submit button
  const btnX = fieldX + fieldW + 18;
  roundRectPath(ctx, btnX, fieldY, btnW, 64, 14);
  ctx.fillStyle = COLORS.red;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = COLORS.ink;
  ctx.stroke();
  ctx.fillStyle = COLORS.white;
  ctx.textAlign = 'center';
  ctx.font = `800 24px ${FONT_MONO}`;
  ctx.fillText(ch.submitLabel, btnX + btnW / 2, fieldY + 33);

  // Grid output card below
  const gX = 80;
  const gY = 615;
  const gW = 920;
  const gH = 610;
  drawHardCard(ctx, gX, gY, gW, gH, 26);

  ctx.textAlign = 'left';
  ctx.font = `700 22px ${FONT_MONO}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(ch.gridTitle, gX + 34, gY + 42);

  ctx.textAlign = 'right';
  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(ch.gridSubtitle, gX + gW - 34, gY + 42);

  // 2x3 tiles
  const padX = 32;
  const gap = 18;
  const tileW = (gW - padX * 2 - gap * 2) / 3;
  const tileH = 190;
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const tx = gX + padX + col * (tileW + gap);
    const ty = gY + 76 + row * (tileH + gap);

    roundRectPath(ctx, tx, ty, tileW, tileH, 16);
    ctx.fillStyle = '#FAF9F7';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#CFCBC4';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `700 18px ${FONT_MONO}`;
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(`${ch.tilePrefix} ${i + 1}`, tx + 16, ty + 24);

    const readyThreshold = 0.34 + i * 0.08;
    if (p > readyThreshold) {
      // Tile 5 starts blurred and sharpens smoothly
      const blurAmt = i === 4 ? Math.max(0, (0.82 - p) * 26) : 0;
      drawMotifIllustration(ctx, tx + 14, ty + 42, tileW - 28, tileH - 56, motif, blurAmt);

      ctx.textAlign = 'right';
      ctx.font = `700 17px ${FONT_MONO}`;
      ctx.fillStyle = COLORS.green;
      ctx.fillText('OK ✓', tx + tileW - 14, ty + 24);
    } else {
      ctx.textAlign = 'center';
      ctx.font = `500 17px ${FONT_MONO}`;
      ctx.fillStyle = COLORS.muted;
      ctx.fillText('ban raha hai...', tx + tileW / 2, ty + tileH * 0.6);
    }
  }

  // Palette consistency pill inside card bottom
  const palW = 540;
  const palH = 44;
  const palX = (REEL_WIDTH - palW) / 2;
  const palY = gY + gH - 96;
  drawPill(ctx, palX, palY, palW, palH, '#F4F2EE', COLORS.ink, 2.5);
  const swatches = ['#4A81A8', '#C93B2B', '#E58E26', '#189838'];
  swatches.forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(palX + 34 + idx * 24, palY + palH / 2, 8, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.textAlign = 'left';
  ctx.font = `700 19px ${FONT_MONO}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(ch.palettePill, palX + 140, palY + palH / 2 + 1, palW - 160);

  // Stamp across bottom of card
  const stampScale = easeOutBack((p - 0.55) * 4);
  drawAngledStamp(ctx, REEL_WIDTH / 2, gY + gH - 28, ch.stampText, -2.5, stampScale);
}

function drawChapter05(
  ctx: CanvasRenderingContext2D,
  ch: Chapter05Step3,
  p: number,
  motif: IllustrationMotif
) {
  drawStepPill(ctx, ch.stepNumberLabel, ch.stepTitle, 345);

  const cardX = 80;
  const cardY = 465;
  const cardW = 920;
  const cardH = 540;
  drawHardCard(ctx, cardX, cardY, cardW, cardH, 26);

  // Studio window top bar
  const barY = cardY + 42;
  [COLORS.red, '#F59E0B', COLORS.green].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(cardX + 38 + i * 26, barY, 8, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `800 26px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(ch.studioTitle, cardX + 128, barY + 1);

  // Red LIVE pill
  drawPill(ctx, cardX + cardW - 134, barY - 19, 102, 38, COLORS.red);
  ctx.fillStyle = COLORS.white;
  ctx.font = `700 19px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText('● LIVE', cardX + cardW - 83, barY + 1);

  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cardX, cardY + 84);
  ctx.lineTo(cardX + cardW, cardY + 84);
  ctx.stroke();

  // 4 progress rows
  const rows = ch.rows.slice(0, 4);
  rows.forEach((row, idx) => {
    const ry = cardY + 110 + idx * 102;
    const rowW = cardW - 64;
    roundRectPath(ctx, cardX + 32, ry, rowW, 82, 16);
    ctx.fillStyle = '#FAF9F7';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#CFCBC4';
    ctx.stroke();

    // Small motif thumbnail
    drawMotifIllustration(ctx, cardX + 46, ry + 11, 78, 60, motif);

    ctx.textAlign = 'left';
    ctx.font = `800 24px ${FONT_SANS}`;
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(row.label, cardX + 144, ry + 42);

    // Row progress timing
    const startT = idx * 0.14;
    const endT = startT + 0.32;
    const rowP = clamp((p - startT) / (endT - startT));
    const isDone = rowP >= 0.99;

    const barX = cardX + 340;
    const barW = 310;
    ctx.fillStyle = COLORS.emptyBlock;
    roundRectPath(ctx, barX, ry + 34, barW, 14, 7);
    ctx.fill();

    if (rowP > 0) {
      ctx.fillStyle = isDone ? COLORS.green : COLORS.blue;
      roundRectPath(ctx, barX, ry + 34, barW * rowP, 14, 7);
      ctx.fill();
    }

    ctx.textAlign = 'right';
    ctx.font = `700 20px ${FONT_MONO}`;
    if (isDone) {
      ctx.fillStyle = COLORS.green;
      ctx.fillText(row.doneText, cardX + rowW + 12, ry + 42);
    } else if (rowP > 0) {
      ctx.fillStyle = COLORS.red;
      ctx.fillText(`${row.activeText} ${Math.round(rowP * 100)}%`, cardX + rowW + 12, ry + 42);
    } else {
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(row.waitText, cardX + rowW + 12, ry + 42);
    }
  });

  // Timeline card below
  if (p > 0.52) {
    const tlAlpha = easeOutCubic((p - 0.52) * 4);
    ctx.save();
    ctx.globalAlpha = tlAlpha;
    const tlY = cardY + cardH + 46;
    drawHardCard(ctx, cardX, tlY, cardW, 175, 22);

    ctx.textAlign = 'left';
    ctx.font = `700 21px ${FONT_MONO}`;
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(ch.timelineLabel, cardX + 28, tlY + 34);

    ctx.fillStyle = COLORS.green;
    ctx.fillText('▶ PLAYING', cardX + 360, tlY + 34);

    for (let i = 0; i < 4; i++) {
      drawMotifIllustration(ctx, cardX + 28 + i * 218, tlY + 58, 206, 94, motif);
    }

    const readyScale = easeOutBack((p - 0.72) * 4.5);
    drawAngledStamp(ctx, cardX + cardW - 210, tlY + 128, ch.readyBadgeText, -3, readyScale, COLORS.green);
    ctx.restore();
  }
}

function drawChapter06(ctx: CanvasRenderingContext2D, ch: Chapter06Sach, p: number) {
  drawHeadline(ctx, ch.headline, 360);

  const cardX = 80;
  const cardY = 535;
  const cardW = 920;
  const cardH = 490;
  drawHardCard(ctx, cardX, cardY, cardW, cardH, 26);

  // Header
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `700 26px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(ch.meterTitle, cardX + 42, cardY + 54, cardW - 290);

  ctx.font = `700 20px ${FONT_MONO}`;
  const tagW = ctx.measureText(ch.meterTag).width + 38;
  drawPill(ctx, cardX + cardW - tagW - 38, cardY + 33, tagW, 42, COLORS.ink);
  ctx.fillStyle = COLORS.white;
  ctx.textAlign = 'center';
  ctx.fillText(ch.meterTag, cardX + cardW - tagW / 2 - 38, cardY + 55);

  // Animated countdown
  const countRatio = clamp(p / 0.72);
  const currentNum = Math.round(ch.startValue + (ch.endValue - ch.startValue) * countRatio);
  const isExhausted = countRatio >= 0.98 || currentNum === 0;

  ctx.textAlign = 'left';
  ctx.font = `800 132px ${FONT_SANS}`;
  ctx.fillStyle = isExhausted ? COLORS.red : COLORS.ink;
  ctx.fillText(String(currentNum), cardX + 42, cardY + 178);
  const numW = ctx.measureText(String(currentNum)).width;

  ctx.font = `800 32px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(ch.valueUnitLabel, cardX + 70 + numW, cardY + 154, cardW - numW - 110);

  ctx.font = `500 22px ${FONT_MONO}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(ch.allowanceLine, cardX + 70 + numW, cardY + 202, cardW - numW - 110);

  // 10-block meter
  const blocks = 10;
  const remainingBlocks = Math.round((1 - countRatio) * blocks);
  const bGap = 12;
  const totalBlockW = cardW - 84;
  const bW = (totalBlockW - bGap * (blocks - 1)) / blocks;
  const bY = cardY + 278;

  for (let i = 0; i < blocks; i++) {
    const bx = cardX + 42 + i * (bW + bGap);
    const active = i < remainingBlocks;
    ctx.fillStyle = active ? (remainingBlocks <= 3 ? COLORS.red : COLORS.blue) : COLORS.emptyBlock;
    roundRectPath(ctx, bx, bY, bW, 48, 8);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = active ? COLORS.ink : '#C8C4BE';
    ctx.stroke();
  }

  // Cost pills inside bottom of card
  const pills = ch.costPills.slice(0, 4);
  const pGap = 16;
  const pW = (cardW - 84 - pGap * (pills.length - 1)) / Math.max(1, pills.length);
  pills.forEach((pill, idx) => {
    const show = p > 0.14 + idx * 0.14;
    if (!show) return;
    const px = cardX + 42 + idx * (pW + pGap);
    const py = cardY + 365;
    roundRectPath(ctx, px, py, pW, 74, 14);
    ctx.fillStyle = '#FFF5F5';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.red;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `700 20px ${FONT_MONO}`;
    ctx.fillStyle = COLORS.red;
    ctx.fillText(pill, px + pW / 2, py + 38, pW - 16);
  });

  // Red KHATAM! stamp
  const stampScale = easeOutBack((p - 0.65) * 4);
  drawAngledStamp(ctx, cardX + cardW - 165, cardY + 185, ch.stampText, -6, stampScale);

  // Bottom black action pill
  if (p > 0.72) {
    const alpha = easeOutCubic((p - 0.72) * 4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 26px ${FONT_SANS}`;
    const pillW = Math.min(820, ctx.measureText(ch.bottomActionPill).width + 80);
    const py = cardY + cardH + 56;
    drawPill(ctx, (REEL_WIDTH - pillW) / 2, py, pillW, 68, COLORS.ink);
    ctx.fillStyle = COLORS.white;
    ctx.textAlign = 'center';
    ctx.fillText(ch.bottomActionPill, REEL_WIDTH / 2, py + 35, pillW - 36);
    ctx.restore();
  }
}

function drawChapter07(
  ctx: CanvasRenderingContext2D,
  ch: Chapter07Cta,
  p: number,
  plan: ReelPlan
): { showKaraoke: boolean } {
  const isFinalBeat = p >= 0.54;

  if (!isFinalBeat) {
    // Beat 7A: Mock post card
    const cardX = 80;
    const cardY = 390;
    const cardW = 920;
    const cardH = 740;
    drawHardCard(ctx, cardX, cardY, cardW, cardH, 26);

    // Creator header
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.arc(cardX + 58, cardY + 58, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.white;
    ctx.font = `700 20px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ai', cardX + 58, cardY + 59);

    ctx.textAlign = 'left';
    ctx.font = `800 26px ${FONT_SANS}`;
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(plan.creatorHandle, cardX + 100, cardY + 46);

    ctx.font = `500 20px ${FONT_SANS}`;
    ctx.fillStyle = COLORS.muted;
    ctx.fillText('Original audio', cardX + 100, cardY + 76);

    // Media preview box with 3 reused-illustration tiles + red play button
    const mediaX = cardX + 34;
    const mediaY = cardY + 114;
    const mediaW = cardW - 68;
    const mediaH = 310;
    roundRectPath(ctx, mediaX, mediaY, mediaW, mediaH, 18);
    ctx.fillStyle = '#F5F3F0';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = COLORS.ink;
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      drawMotifIllustration(ctx, mediaX + 22 + i * 274, mediaY + 22, 260, 152, plan.motif);
    }

    ctx.textAlign = 'center';
    ctx.font = `800 38px ${FONT_SANS}`;
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(ch.postTitle, mediaX + mediaW / 2, mediaY + 216, mediaW - 40);

    // Red play circle
    ctx.fillStyle = COLORS.red;
    ctx.beginPath();
    ctx.arc(mediaX + mediaW / 2, mediaY + 266, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.white;
    ctx.beginPath();
    ctx.moveTo(mediaX + mediaW / 2 - 7, mediaY + 255);
    ctx.lineTo(mediaX + mediaW / 2 + 12, mediaY + 266);
    ctx.lineTo(mediaX + mediaW / 2 - 7, mediaY + 277);
    ctx.closePath();
    ctx.fill();

    // Post caption
    ctx.textAlign = 'left';
    ctx.font = `700 24px ${FONT_SANS}`;
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(plan.creatorHandle, cardX + 36, cardY + 462);
    const handleW = ctx.measureText(plan.creatorHandle).width;

    ctx.font = `500 24px ${FONT_SANS}`;
    ctx.fillText(` ${ch.postCaption}`, cardX + 44 + handleW, cardY + 462, cardW - 96 - handleW);

    // Blue guide link box
    const boxX = cardX + 34;
    const boxY = cardY + 516;
    const boxW = cardW - 68;
    const boxH = 112;
    roundRectPath(ctx, boxX, boxY, boxW, boxH, 16);
    ctx.fillStyle = COLORS.blueSoft;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.blue;
    ctx.stroke();

    ctx.font = `700 20px ${FONT_MONO}`;
    ctx.fillStyle = '#336699';
    ctx.fillText(ch.postGuideBoxHeader, boxX + 26, boxY + 36);

    ctx.font = `700 25px ${FONT_MONO}`;
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(ch.guideUrlDisplay, boxX + 26, boxY + 76, boxW - 52);

    // Caption redirect line below box
    ctx.textAlign = 'center';
    ctx.font = `600 22px ${FONT_MONO}`;
    ctx.fillStyle = COLORS.muted;
    ctx.fillText(ch.captionRedirectLine, REEL_WIDTH / 2, cardY + 678);

    // Cursor moving toward guide box
    drawCursor(ctx, cardX + 660 - p * 260, cardY + 760 - p * 160);

    return { showKaraoke: true };
  }

  // Beat 7B: Final centered red-border card, NO karaoke pill
  const beatP = clamp((p - 0.54) / 0.46);
  const scale = 0.94 + 0.06 * easeOutCubic(beatP * 3);

  ctx.save();
  ctx.translate(REEL_WIDTH / 2, 740);
  ctx.scale(scale, scale);
  ctx.translate(-REEL_WIDTH / 2, -740);

  const cardX = 110;
  const cardY = 530;
  const cardW = 860;
  const cardH = 380;
  drawHardCard(ctx, cardX, cardY, cardW, cardH, 28, COLORS.red, COLORS.red, 5, 10, COLORS.white);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 24px ${FONT_MONO}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(ch.finalCardKicker, REEL_WIDTH / 2, cardY + 72);

  drawHeadline(ctx, ch.finalCardHeadline, cardY + 185, cardW - 80);

  ctx.textAlign = 'center';
  ctx.font = `600 24px ${FONT_MONO}`;
  ctx.fillStyle = COLORS.blue;
  ctx.fillText(ch.guideUrlDisplay, REEL_WIDTH / 2, cardY + 314, cardW - 80);

  ctx.restore();

  // Creator chip below card
  const chipY = 1005;
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.arc(340, chipY, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.white;
  ctx.font = `700 24px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ai', 340, chipY + 1);

  ctx.textAlign = 'left';
  ctx.font = `800 32px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(plan.creatorHandle, 392, chipY - 12);

  ctx.font = `500 22px ${FONT_MONO}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(plan.creatorSubtitle, 392, chipY + 22);

  // Follow kar lo! in large red italic serif
  ctx.textAlign = 'center';
  ctx.font = `italic 700 84px ${FONT_SERIF}`;
  ctx.fillStyle = COLORS.red;
  ctx.fillText(ch.followCtaText, REEL_WIDTH / 2, 1185);

  // Small mono tagline
  ctx.font = `500 26px ${FONT_MONO}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(ch.taglineText, REEL_WIDTH / 2, 1280, 920);

  return { showKaraoke: false };
}

export function renderReelFrame(
  ctx: CanvasRenderingContext2D,
  plan: ReelPlan,
  chapterIndex: number,
  chapterProgress: number,
  globalProgress: number
) {
  const chapter = plan.chapters[chapterIndex];
  if (!chapter) return;

  const p = clamp(chapterProgress);
  drawBackgroundAndChrome(ctx, chapter, chapterIndex, globalProgress);

  let showKaraoke = true;

  switch (chapter.id) {
    case '01':
      drawChapter01(ctx, chapter, p, plan.motif);
      break;
    case '02':
      drawChapter02(ctx, chapter, p, plan);
      break;
    case '03':
      drawChapter03(ctx, chapter, p);
      break;
    case '04':
      drawChapter04(ctx, chapter, p, plan.motif);
      break;
    case '05':
      drawChapter05(ctx, chapter, p, plan.motif);
      break;
    case '06':
      drawChapter06(ctx, chapter, p);
      break;
    case '07': {
      const res = drawChapter07(ctx, chapter, p, plan);
      showKaraoke = res.showKaraoke;
      break;
    }
  }

  if (showKaraoke) {
    drawKaraokePill(ctx, chapter.voiceoverText, p);
  }
}
