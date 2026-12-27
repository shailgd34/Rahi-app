import fs from 'node:fs';
import path from 'node:path';
import PptxGenJS from 'pptxgenjs';

const toBase64Png = (imgPath) =>
  `data:image/png;base64,${fs.readFileSync(imgPath).toString('base64')}`;

const ROOT = 'e:/Rahi App';
const PRES = 'e:/Rahi App/presentation';
const SHOTS = path.join(PRES, 'screenshots');
const VIDS = path.join(PRES, 'videos');
const ASSETS = path.join(ROOT, 'public/assets');
const LOGOS = path.join(ROOT, 'public/logo');
const OUT_PPTX = path.join(PRES, 'Raahi_Product_Vision_and_UX_Strategy.pptx');

// Palette tokens derived from src/styles/tokens.css & AdminPortal
const C = {
  sapphire: '1E3A8A',
  deepNavy: '0F1E4A',
  midnight: '0B1536',
  cyan: '06B6D4',
  cyanDark: '0E7490',
  cyanTint: 'ECFEFF',
  amber: 'F59E0B',
  amberDark: 'B45309',
  amberTint: 'FFFBEB',
  emerald: '15803D',
  emeraldTint: 'ECFDF5',
  rose: 'DC2626',
  roseTint: 'FEF2F2',
  ridePurple: '7C3AED',
  rideTint: 'F5F3FF',
  stayPink: 'DB2777',
  stayTint: 'FDF2F8',
  canvas: 'F8FAFC',
  surface: 'FFFFFF',
  surfaceAlt: 'F1F5F9',
  tintBlue: 'EFF6FF',
  ink: '0F172A',
  ink2: '334155',
  muted: '64748B',
  line: 'E2E8F0',
};

const FONT = 'Segoe UI';

const pptx = new PptxGenJS();
pptx.defineLayout({ name: 'RAAHI_WIDE_16x9', width: 13.333, height: 7.5 });
pptx.layout = 'RAAHI_WIDE_16x9'; // Exact 13.333 x 7.5 in widescreen canvas
pptx.author = 'Raahi Product & UX Team';
pptx.company = 'Raahi';
pptx.subject = 'Product Vision, UX Research & Platform Strategy';
pptx.title = 'Raahi — Product Vision & UX Strategy';

// Reusable helpers (every element stays an independent editable PPTX shape)
function addSlideHeader(slide, eyebrow, title, pageNum, opts = {}) {
  const dark = Boolean(opts.dark);
  // Morph-ready top bar logo + breadcrumb
  slide.addImage({
    path: path.join(LOGOS, dark ? 'rahi-icon-white.png' : 'rahi-icon.png'),
    x: 0.65,
    y: 0.36,
    w: 0.28,
    h: 0.28,
    sizing: { type: 'contain', w: 0.28, h: 0.28 },
    objectName: '!!brand_mark',
  });
  slide.addText(eyebrow.toUpperCase(), {
    x: 1.02,
    y: 0.36,
    w: 6.5,
    h: 0.28,
    fontFace: FONT,
    fontSize: 10.5,
    bold: true,
    charSpacing: 1.8,
    color: dark ? '93C5FD' : C.sapphire,
    valign: 'middle',
    objectName: '!!eyebrow_label',
  });
  slide.addText(`${String(pageNum).padStart(2, '0')} / 15`, {
    x: 11.4,
    y: 0.36,
    w: 1.28,
    h: 0.28,
    fontFace: FONT,
    fontSize: 10.5,
    bold: true,
    color: dark ? '94A3B8' : C.muted,
    align: 'right',
    valign: 'middle',
    objectName: 'slide_counter',
  });
  slide.addText(title, {
    x: 0.65,
    y: 0.72,
    w: opts.titleW ?? 12.03,
    h: opts.titleH ?? 0.56,
    fontFace: FONT,
    fontSize: opts.titleSize ?? 23,
    bold: true,
    color: dark ? 'FFFFFF' : C.ink,
    valign: 'top',
    margin: 0,
    objectName: '!!slide_title',
  });
  // Thin hairline divider
  slide.addShape(pptx.ShapeType.rect, {
    x: 0.65,
    y: opts.dividerY ?? 1.38,
    w: 12.03,
    h: 0.015,
    fill: { color: dark ? '1E3A8A' : C.line },
    line: { color: dark ? '1E3A8A' : C.line, width: 0 },
  });
}

function addMobileFrame(slide, imgPath, x, y, h, opts = {}) {
  const screenW = h * (393 / 852);
  const padX = 0.09;
  const padY = 0.14;
  // Dark phone bezel
  slide.addShape(pptx.ShapeType.roundRect, {
    x: x - padX,
    y: y - padY,
    w: screenW + padX * 2,
    h: h + padY * 2,
    rectRadius: 0.18,
    fill: { color: opts.lightBezel ? 'FFFFFF' : '0F172A' },
    line: { color: opts.lightBezel ? C.line : '334155', width: 1.5 },
    shadow: { type: 'outer', blur: 10, offset: 3, angle: 45, opacity: 0.18, color: '0F172A' },
    objectName: opts.frameObjectName,
  });
  // Top speaker pill
  slide.addShape(pptx.ShapeType.roundRect, {
    x: x + screenW / 2 - 0.24,
    y: y - 0.085,
    w: 0.48,
    h: 0.04,
    rectRadius: 0.02,
    fill: { color: opts.lightBezel ? 'CBD5E1' : '334155' },
  });
  slide.addImage({
    path: imgPath,
    x,
    y,
    w: screenW,
    h,
    sizing: { type: 'contain', w: screenW, h },
    objectName: opts.imgObjectName,
  });
  if (opts.caption) {
    slide.addText(opts.caption, {
      x: x - 0.15,
      y: y + h + padY + 0.07,
      w: screenW + 0.3,
      h: 0.32,
      fontFace: FONT,
      fontSize: 10.5,
      bold: true,
      color: opts.darkBg ? 'E2E8F0' : C.ink2,
      align: 'center',
      margin: 0,
    });
  }
  return screenW;
}

function addMobileVideoFrame(slide, mp4Path, posterPath, x, y, h, opts = {}) {
  const screenW = h * (392 / 852);
  const padX = 0.09;
  const padY = 0.14;
  slide.addShape(pptx.ShapeType.roundRect, {
    x: x - padX,
    y: y - padY,
    w: screenW + padX * 2,
    h: h + padY * 2,
    rectRadius: 0.18,
    fill: { color: '0F172A' },
    line: { color: '334155', width: 1.5 },
    shadow: { type: 'outer', blur: 12, offset: 4, angle: 45, opacity: 0.22, color: '0F172A' },
    objectName: opts.frameObjectName,
  });
  slide.addMedia({
    type: 'video',
    path: mp4Path,
    cover: toBase64Png(posterPath),
    x,
    y,
    w: screenW,
    h,
    objectName: opts.videoObjectName ?? 'demo_video',
  });
  if (opts.caption) {
    slide.addText(opts.caption, {
      x: x - 0.2,
      y: y + h + padY + 0.07,
      w: screenW + 0.4,
      h: 0.34,
      fontFace: FONT,
      fontSize: 10.5,
      bold: true,
      color: C.sapphire,
      align: 'center',
      margin: 0,
    });
  }
}

function addBadge(slide, text, x, y, w, bg, fg) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w,
    h: 0.3,
    rectRadius: 0.06,
    fill: { color: bg },
    line: { color: bg, width: 0 },
  });
  slide.addText(text, {
    x,
    y,
    w,
    h: 0.3,
    fontFace: FONT,
    fontSize: 10,
    bold: true,
    color: fg,
    align: 'center',
    valign: 'middle',
    margin: 0,
  });
}

// =========================================================================
// SLIDE 1: COVER PAGE (Deep Royal Sapphire Hero + Real Phone Mockup)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.deepNavy };

  // Architectural geometric accent bands (editable shapes)
  s.addShape(pptx.ShapeType.rect, {
    x: 8.65,
    y: 0,
    w: 4.683,
    h: 7.5,
    fill: { color: C.sapphire },
    line: { color: C.sapphire, width: 0 },
  });
  s.addShape(pptx.ShapeType.rect, {
    x: 8.62,
    y: 0,
    w: 0.04,
    h: 7.5,
    fill: { color: C.cyan },
    line: { color: C.cyan, width: 0 },
  });
  // Subtle geometric decorative ring
  s.addShape(pptx.ShapeType.ellipse, {
    x: 9.1,
    y: 0.65,
    w: 3.8,
    h: 3.8,
    fill: { color: C.sapphire, transparency: 100 },
    line: { color: '3B82F6', width: 1, dashType: 'dash' },
  });

  // Top brand lockup (official Rahi white icon + wordmark)
  s.addImage({
    path: path.join(LOGOS, 'rahi-icon-white.png'),
    x: 0.75,
    y: 0.65,
    w: 0.52,
    h: 0.52,
    sizing: { type: 'contain', w: 0.52, h: 0.52 },
    objectName: '!!brand_mark',
  });
  s.addText('RAAHI', {
    x: 1.38,
    y: 0.65,
    w: 2.2,
    h: 0.34,
    fontFace: FONT,
    fontSize: 20,
    bold: true,
    charSpacing: 2,
    color: 'FFFFFF',
    margin: 0,
  });
  s.addText('A HELPING HAND', {
    x: 1.38,
    y: 0.96,
    w: 2.4,
    h: 0.22,
    fontFace: FONT,
    fontSize: 9.5,
    bold: true,
    charSpacing: 2.2,
    color: '93C5FD',
    margin: 0,
  });

  addBadge(s, 'PRODUCT VISION & UX STRATEGY', 0.75, 1.85, 2.75, '1E3A8A', '67E8F9');
  addBadge(s, 'FOOD · RIDE · STAY', 3.65, 1.85, 1.95, C.amber, '0F172A');

  s.addText('Connecting local\nneeds with confidence.', {
    x: 0.75,
    y: 2.35,
    w: 7.3,
    h: 1.85,
    fontFace: FONT,
    fontSize: 44,
    bold: true,
    color: 'FFFFFF',
    valign: 'top',
    margin: 0,
    objectName: '!!slide_title',
  });

  s.addText(
    'A bilingual hyperlocal marketplace prototype unifying homemade Food, shared Rides, and residential Stays through transparent paid introductions and human-verified trust.',
    {
      x: 0.75,
      y: 4.35,
      w: 7.1,
      h: 1.05,
      fontFace: FONT,
      fontSize: 16,
      color: 'CBD5E1',
      valign: 'top',
      margin: 0,
    },
  );

  // Bottom quick spec strip
  const specs = [
    ['SCOPE', 'Customer + Provider + Admin'],
    ['LANGUAGES', 'English & हिन्दी + Voice'],
    ['EVIDENCE', 'Codebase Audit + UI Captures'],
  ];
  specs.forEach(([k, v], i) => {
    const sx = 0.75 + i * 2.55;
    s.addText(k, {
      x: sx,
      y: 5.95,
      w: 2.4,
      h: 0.22,
      fontFace: FONT,
      fontSize: 9.5,
      bold: true,
      charSpacing: 1.4,
      color: '67E8F9',
      margin: 0,
    });
    s.addText(v, {
      x: sx,
      y: 6.18,
      w: 2.45,
      h: 0.34,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: 'FFFFFF',
      margin: 0,
    });
  });

  // Hero device mockup on right (clean unobstructed onboarding screen)
  addMobileFrame(s, path.join(SHOTS, 'mob_onboarding.png'), 9.8, 0.9, 5.45, {
    frameObjectName: '!!hero_phone',
    imgObjectName: '!!hero_screen',
  });

  s.addNotes(
    'Slide 1 Notes: Cover page introducing Raahi ("A Helping Hand"). Reuses original Raahi white icon mark, deep Royal Sapphire palette (#0F1E4A / #1E3A8A), and live onboarding capture.',
  );
}

// =========================================================================
// SLIDE 2: PRODUCT OVERVIEW (Asymmetric Editorial + Live Screen)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.canvas };
  addSlideHeader(
    s,
    'Product Overview',
    'One paid-introduction utility across three everyday local needs.',
    2,
  );

  // Left: 3 Distinct Platform Pillars (vertical clean stack with left color border lines, not boxy grid)
  const pillars = [
    {
      tag: 'DEMAND SIDE · /app/*',
      title: 'Customer Discovery App',
      desc: 'Browse nearby Food, Ride, and Stay offers in English or Hindi. Compare dietary tags, routes, or deposit terms before paying ₹9 to unlock phone, WhatsApp, chat & exact location.',
      accent: C.sapphire,
      bg: C.tintBlue,
    },
    {
      tag: 'SUPPLY SIDE · /provider/*',
      title: 'Service Provider Workspace',
      desc: 'Create services in 4 steps or via bilingual AI Voice Assistant. Providers pay a listing fee (₹29 seed default; ₹49–₹99 category plans) while editing availability/portions free.',
      accent: C.ridePurple,
      bg: C.rideTint,
    },
    {
      tag: 'OPERATIONS · /admin-portal/*',
      title: 'Enterprise Trust & Admin System',
      desc: '2FA role-based portal separating KYC document verification, listing moderation, unlock revenue tracking (separate from service price), refunds & 3-panel support.',
      accent: C.emerald,
      bg: C.emeraldTint,
    },
  ];

  pillars.forEach((p, idx) => {
    const py = 1.75 + idx * 1.48;
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: py,
      w: 8.15,
      h: 1.28,
      rectRadius: 0.08,
      fill: { color: C.surface },
      line: { color: C.line, width: 1 },
      objectName: `overview_pillar_${idx + 1}`,
    });
    // Left vertical accent stripe
    s.addShape(pptx.ShapeType.rect, {
      x: 0.65,
      y: py + 0.16,
      w: 0.07,
      h: 0.96,
      fill: { color: p.accent },
      line: { color: p.accent, width: 0 },
    });
    addBadge(s, p.tag, 0.92, py + 0.16, 2.35, p.bg, p.accent);
    s.addText(p.title, {
      x: 0.92,
      y: py + 0.48,
      w: 7.6,
      h: 0.3,
      fontFace: FONT,
      fontSize: 15,
      bold: true,
      color: C.ink,
      margin: 0,
    });
    s.addText(p.desc, {
      x: 0.92,
      y: py + 0.78,
      w: 7.6,
      h: 0.44,
      fontFace: FONT,
      fontSize: 11.5,
      color: C.ink2,
      margin: 0,
    });
  });

  // Explicit platform boundary callout at bottom left
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.65,
    y: 6.26,
    w: 8.15,
    h: 0.78,
    rectRadius: 0.08,
    fill: { color: C.deepNavy },
    line: { color: C.deepNavy, width: 0 },
  });
  s.addText(
    'CORE ECONOMIC BOUNDARY:  Raahi sells verified contact access (₹9) & listing visibility (₹29–₹99) — not delivery dispatch or booking escrow. Listed meal, ride, and rent prices settle directly offline.',
    {
      x: 0.88,
      y: 6.32,
      w: 7.7,
      h: 0.66,
      fontFace: FONT,
      fontSize: 11.5,
      bold: true,
      color: 'E0F2FE',
      valign: 'middle',
      margin: 0,
    },
  );

  // Right: Live Customer Food Home inside phone frame
  addMobileFrame(s, path.join(SHOTS, 'mob_food_home.png'), 9.85, 1.75, 4.9, {
    frameObjectName: '!!hero_phone',
    imgObjectName: '!!hero_screen',
    caption: 'Live Customer Discovery (Vijay Nagar, Indore)',
  });

  s.addNotes(
    'Slide 2 Notes: Clearly explains the 3-surface ecosystem and explicitly separates Raahi platform fees (₹9 unlock / listing fee) from peer-to-peer service prices.',
  );
}

// =========================================================================
// SLIDE 3: PROBLEM STATEMENT (Two-Sided Friction + Validated vs Hypothesis)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.surface };
  addSlideHeader(
    s,
    'Problem Statement',
    'Informal local discovery creates booking ambiguity and silent-lead risk.',
    3,
  );

  // Left Column: Customer Frictions
  s.addShape(pptx.ShapeType.rect, {
    x: 0.65,
    y: 1.72,
    w: 5.75,
    h: 0.05,
    fill: { color: C.sapphire },
    line: { color: C.sapphire, width: 0 },
  });
  s.addText('CUSTOMER FRICTION (DEMAND SIDE)', {
    x: 0.65,
    y: 1.86,
    w: 5.75,
    h: 0.34,
    fontFace: FONT,
    fontSize: 13,
    bold: true,
    charSpacing: 1,
    color: C.sapphire,
    margin: 0,
  });

  const custRisks = [
    ['01  Fragmented Informal Channels', 'Finding tiffins, shared cabs, or rooms relies on noisy WhatsApp groups and local brokers with zero standardized filters.', 'HYPOTHESIS'],
    ['02  Unlock vs. Booking Confusion', 'Paying a ₹9 Get Details fee risks being misread as a confirmed meal, reserved ride seat, or held rental room.', 'HIGH RISK · HYPOTHESIS'],
    ['03  Silent Provider Drop-Off', 'Without clear SLA or fast refund paths, an unresponsive provider after unlock erodes willingness to retry.', 'NEEDS LAB TEST'],
  ];

  custRisks.forEach(([h, d, tag], i) => {
    const ry = 2.34 + i * 1.18;
    s.addText(h, {
      x: 0.65,
      y: ry,
      w: 3.9,
      h: 0.28,
      fontFace: FONT,
      fontSize: 13.5,
      bold: true,
      color: C.ink,
      margin: 0,
    });
    addBadge(s, tag, 4.65, ry, 1.75, C.amberTint, C.amberDark);
    s.addText(d, {
      x: 0.65,
      y: ry + 0.34,
      w: 5.75,
      h: 0.56,
      fontFace: FONT,
      fontSize: 11.5,
      color: C.ink2,
      margin: 0,
    });
    if (i < 2) {
      s.addShape(pptx.ShapeType.rect, {
        x: 0.65,
        y: ry + 1.02,
        w: 5.75,
        h: 0.012,
        fill: { color: C.line },
        line: { color: C.line, width: 0 },
      });
    }
  });

  // Vertical Center Divider
  s.addShape(pptx.ShapeType.rect, {
    x: 6.66,
    y: 1.72,
    w: 0.015,
    h: 4.15,
    fill: { color: C.line },
    line: { color: C.line, width: 0 },
  });

  // Right Column: Provider Frictions
  s.addShape(pptx.ShapeType.rect, {
    x: 6.95,
    y: 1.72,
    w: 5.73,
    h: 0.05,
    fill: { color: C.stayPink },
    line: { color: C.stayPink, width: 0 },
  });
  s.addText('PROVIDER FRICTION (SUPPLY SIDE)', {
    x: 6.95,
    y: 1.86,
    w: 5.73,
    h: 0.34,
    fontFace: FONT,
    fontSize: 13,
    bold: true,
    charSpacing: 1,
    color: C.stayPink,
    margin: 0,
  });

  const provRisks = [
    ['01  Upfront Listing Hesitation', 'Local cooks, drivers & hosts may hesitate to pay ₹29–₹99 before observing real neighbourhood demand.', 'HYPOTHESIS'],
    ['02  High Mobile Form Abandonment', 'Entering allergens, stops, or house rules on small screens discourages solo micro-entrepreneurs.', 'DESIGNED MITIGATION'],
    ['03  Unclear Fee & KYC Gating', 'Current checkout skips verification before live publish despite policy expectations, creating trust conflict.', 'VALIDATED GAP (CODE)'],
  ];

  provRisks.forEach(([h, d, tag], i) => {
    const ry = 2.34 + i * 1.18;
    s.addText(h, {
      x: 6.95,
      y: ry,
      w: 3.85,
      h: 0.28,
      fontFace: FONT,
      fontSize: 13.5,
      bold: true,
      color: C.ink,
      margin: 0,
    });
    const isCode = tag.includes('CODE');
    addBadge(
      s,
      tag,
      10.88,
      ry,
      1.8,
      isCode ? C.roseTint : C.tintBlue,
      isCode ? C.rose : C.sapphire,
    );
    s.addText(d, {
      x: 6.95,
      y: ry + 0.34,
      w: 5.73,
      h: 0.56,
      fontFace: FONT,
      fontSize: 11.5,
      color: C.ink2,
      margin: 0,
    });
    if (i < 2) {
      s.addShape(pptx.ShapeType.rect, {
        x: 6.95,
        y: ry + 1.02,
        w: 5.73,
        h: 0.012,
        fill: { color: C.line },
        line: { color: C.line, width: 0 },
      });
    }
  });

  // Evidence Rigor Footer Banner
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.65,
    y: 6.1,
    w: 12.03,
    h: 0.92,
    rectRadius: 0.08,
    fill: { color: C.amberTint },
    line: { color: 'FDE68A', width: 1 },
  });
  s.addText(
    'RESEARCH RIGOR DISTINCTION:   Codebase inspection confirms checkout & fee structure risks (e.g., KYC-gate bypass & ₹29 vs. ₹49–₹99 plan drift). Market demand & fee comprehension hypotheses await external field testing with participants.',
    {
      x: 0.9,
      y: 6.18,
      w: 11.55,
      h: 0.76,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: '78350F',
      valign: 'middle',
      margin: 0,
    },
  );
}

// =========================================================================
// SLIDE 4: PRODUCT VISION & OPPORTUNITY (Dark Strategy Anchor + 2x2 Grid)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.canvas };
  addSlideHeader(
    s,
    'Product Vision & Opportunity',
    'Transparent access-first discovery designed for Tier-2 Indian cities.',
    4,
  );

  // Deep Navy Strategy Anchor Panel on Left
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.65,
    y: 1.72,
    w: 5.15,
    h: 5.25,
    rectRadius: 0.12,
    fill: { color: C.deepNavy },
    line: { color: C.deepNavy, width: 0 },
  });
  addBadge(s, 'VISION & MISSION', 0.95, 2.02, 1.75, '1E3A8A', '67E8F9');
  s.addText('Judge any nearby offer and connect with clarity—before spending.', {
    x: 0.95,
    y: 2.52,
    w: 4.55,
    h: 1.35,
    fontFace: FONT,
    fontSize: 23,
    bold: true,
    color: 'FFFFFF',
    margin: 0,
  });
  s.addShape(pptx.ShapeType.rect, {
    x: 0.95,
    y: 4.02,
    w: 0.9,
    h: 0.04,
    fill: { color: C.amber },
    line: { color: C.amber, width: 0 },
  });
  s.addText(
    'Make true upfront cost, real-time availability (portions / seats / rooms), and KYC verification limits explicit—so everyday trust works without high intermediary commissions.',
    {
      x: 0.95,
      y: 4.26,
      w: 4.55,
      h: 1.35,
      fontFace: FONT,
      fontSize: 13.5,
      color: 'CBD5E1',
      margin: 0,
    },
  );
  s.addText('PILOT MODEL: INDORE LOCALITY DEMO (ENGLISH + हिन्दी)', {
    x: 0.95,
    y: 6.32,
    w: 4.55,
    h: 0.3,
    fontFace: FONT,
    fontSize: 10,
    bold: true,
    color: '67E8F9',
    margin: 0,
  });

  // Right 2x2 Strategic Opportunity Blocks (clean high-contrast geometry)
  const opps = [
    {
      num: '01',
      title: 'Zero Service Commission',
      body: 'Flat ₹9 customer unlock (granted permanently per listing) avoids percentage markups on home meals, carpools, or monthly rent.',
      color: C.sapphire,
    },
    {
      num: '02',
      title: 'Bilingual Voice-First Supply',
      body: 'AI Service Assistant fills food/ride/stay listings via Hindi & English speech prompts—lowering digital literacy barriers.',
      color: C.ridePurple,
    },
    {
      num: '03',
      title: 'Privacy Before Payment',
      body: 'Guest users inspect distance, photos & rules while phone numbers and exact street addresses stay blurred until verified unlock.',
      color: C.cyanDark,
    },
    {
      num: '04',
      title: 'Human-Audited Safety Controls',
      body: 'Dedicated Admin portal separates document KYC (Aadhaar/FSSAI/DL/NOC), payment audit logs & quick ₹9 refund governance.',
      color: C.emerald,
    },
  ];

  opps.forEach((o, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const ox = 6.12 + col * 3.35;
    const oy = 1.72 + row * 2.72;
    s.addShape(pptx.ShapeType.roundRect, {
      x: ox,
      y: oy,
      w: 3.15,
      h: 2.52,
      rectRadius: 0.1,
      fill: { color: C.surface },
      line: { color: C.line, width: 1 },
      objectName: `vision_quad_${i + 1}`,
    });
    s.addText(o.num, {
      x: ox + 0.24,
      y: oy + 0.2,
      w: 0.7,
      h: 0.42,
      fontFace: FONT,
      fontSize: 22,
      bold: true,
      color: o.color,
      margin: 0,
    });
    s.addText(o.title, {
      x: ox + 0.24,
      y: oy + 0.72,
      w: 2.68,
      h: 0.36,
      fontFace: FONT,
      fontSize: 15,
      bold: true,
      color: C.ink,
      margin: 0,
    });
    s.addText(o.body, {
      x: ox + 0.24,
      y: oy + 1.15,
      w: 2.68,
      h: 1.18,
      fontFace: FONT,
      fontSize: 11.5,
      color: C.ink2,
      margin: 0,
    });
  });
}

// =========================================================================
// SLIDE 5: FOOD, RIDE & STAY (Lifestyle Visual Triptych + Live Screenshots)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.canvas };
  addSlideHeader(
    s,
    'Core Verticals',
    'Three tailored service structures backed by category-specific schemas.',
    5,
  );

  const cats = [
    {
      name: 'Food & Tiffins',
      tag: '₹50 / 30d plan (₹29 demo)',
      color: C.sapphire,
      tint: C.tintBlue,
      photo: path.join(ASSETS, 'food/food-thali.jpg'),
      screen: path.join(SHOTS, 'mob_food_home.png'),
      bullets: [
        'Diet, allergens & spice clarity',
        'Portion stock & prep window',
        'Free serving updates; ₹25 core edit',
      ],
    },
    {
      name: 'Shared Rides',
      tag: '₹49 / 14d plan (₹25 edit)',
      color: C.ridePurple,
      tint: C.rideTint,
      photo: path.join(ASSETS, 'rides/ride-sedan.jpg'),
      screen: path.join(SHOTS, 'mob_ride_home.png'),
      bullets: [
        'Origin, stops & departure timing',
        'Vehicle details, seats & luggage',
        'Driver DL + RC verification track',
      ],
    },
    {
      name: 'Local Stays',
      tag: '₹99 / 30d plan (₹49 edit)',
      color: C.stayPink,
      tint: C.stayTint,
      photo: path.join(ASSETS, 'stays/stay-studio.jpg'),
      screen: path.join(SHOTS, 'mob_stay_home.png'),
      bullets: [
        'Rent period, deposit & furnishing',
        'Amenities & clear house rules',
        'Identity + Society NOC check track',
      ],
    },
  ];

  cats.forEach((cat, i) => {
    const cx = 0.65 + i * 4.1;
    // Clean container card
    s.addShape(pptx.ShapeType.roundRect, {
      x: cx,
      y: 1.72,
      w: 3.82,
      h: 5.32,
      rectRadius: 0.1,
      fill: { color: C.surface },
      line: { color: C.line, width: 1 },
      objectName: `vertical_col_${i + 1}`,
    });
    // Top realistic lifestyle banner photo (crop-to-fill cleanly)
    s.addImage({
      path: cat.photo,
      x: cx,
      y: 1.72,
      w: 3.82,
      h: 1.48,
      sizing: { type: 'cover', w: 3.82, h: 1.48 },
    });
    // Overlay bottom accent strip
    s.addShape(pptx.ShapeType.rect, {
      x: cx,
      y: 3.16,
      w: 3.82,
      h: 0.05,
      fill: { color: cat.color },
      line: { color: cat.color, width: 0 },
    });

    s.addText(cat.name, {
      x: cx + 0.2,
      y: 3.34,
      w: 2.3,
      h: 0.34,
      fontFace: FONT,
      fontSize: 16,
      bold: true,
      color: C.ink,
      margin: 0,
    });
    addBadge(s, cat.tag, cx + 0.2, 3.72, 2.05, cat.tint, cat.color);

    // Compact bullet points on left half inside column
    s.addText(
      cat.bullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })),
      {
        x: cx + 0.2,
        y: 4.16,
        w: 2.05,
        h: 2.6,
        fontFace: FONT,
        fontSize: 10.5,
        color: C.ink2,
        valign: 'top',
        paraSpaceAfter: 6,
        margin: 0,
      },
    );

    // Overlapping miniature real UI screen inside right corner of card
    addMobileFrame(s, cat.screen, cx + 2.38, 3.56, 2.86, { lightBezel: false });
  });
}

// =========================================================================
// SLIDE 6: TARGET AUDIENCE (Bilingual & Inclusion Matrix + Role Capture)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.surface };
  addSlideHeader(
    s,
    'Target Audience & Accessibility',
    'Designed around dual-role Indian urban & Tier-2 neighbours.',
    6,
  );

  // Editable PowerPoint Table comparing segments
  const tableRows = [
    [
      { text: 'Segment', options: { bold: true, color: 'FFFFFF', fill: { color: C.sapphire } } },
      { text: 'Primary Goal', options: { bold: true, color: 'FFFFFF', fill: { color: C.sapphire } } },
      { text: 'Product Accommodation', options: { bold: true, color: 'FFFFFF', fill: { color: C.sapphire } } },
      { text: 'Research Status', options: { bold: true, color: 'FFFFFF', fill: { color: C.sapphire } } },
    ],
    [
      'Meal Seekers & Home Cooks',
      'Fresh daily meals; sell surplus portions without app delivery overhead',
      'Diet tags, prep timing, 1-tap portion count update',
      'Recruitment target (3+3 planned)',
    ],
    [
      'Commuters & Car Owners',
      'Timed intercity/local rides; share fuel cost with seat clarity',
      'Origin/stops, seat & luggage filters, DL/RC verification track',
      'Recruitment target (3+3 planned)',
    ],
    [
      'Students / Movers & Hosts',
      'Transparent rent + deposit before visiting rooms',
      'Furnished rules, society NOC upload, blurred street pre-unlock',
      'Recruitment target (3+3 planned)',
    ],
    [
      'Hindi-First & Shared Device Users',
      'Navigate & list services without English literacy hurdles',
      'Full EN/हिन्दी UI, 100–130% text scale, Voice AI Assistant',
      'Built in app; needs AT usability test',
    ],
    [
      'Admin Reviewers & Ops',
      'Verify documents, moderate listings, resolve refunds fairly',
      'RBAC roles, masked Aadhaar digits, immutable audit trails',
      'Recruitment target (2 reviewers)',
    ],
  ];

  s.addTable(tableRows, {
    x: 0.65,
    y: 1.72,
    w: 8.65,
    colW: [2.05, 2.3, 2.55, 1.75],
    fontFace: FONT,
    fontSize: 11,
    color: C.ink,
    border: { type: 'solid', color: C.line, pt: 0.75 },
    fill: { color: C.canvas },
    margin: [7, 8, 7, 8],
    valign: 'middle',
  });

  // Accessibility stat strip below table
  const a11yStats = [
    ['44px', 'Minimum touch targets enforced in E2E'],
    ['EN / HI', 'Bilingual copy + live assistant toggle'],
    ['130%', 'Verified large-text scale mode'],
  ];
  a11yStats.forEach(([num, lbl], idx) => {
    const ax = 0.65 + idx * 2.95;
    s.addShape(pptx.ShapeType.roundRect, {
      x: ax,
      y: 5.86,
      w: 2.75,
      h: 1.1,
      rectRadius: 0.08,
      fill: { color: C.tintBlue },
      line: { color: 'BFDBFE', width: 1 },
    });
    s.addText(num, {
      x: ax + 0.16,
      y: 5.96,
      w: 2.4,
      h: 0.42,
      fontFace: FONT,
      fontSize: 22,
      bold: true,
      color: C.sapphire,
      margin: 0,
    });
    s.addText(lbl, {
      x: ax + 0.16,
      y: 6.4,
      w: 2.4,
      h: 0.46,
      fontFace: FONT,
      fontSize: 10.5,
      color: C.ink2,
      margin: 0,
    });
  });

  // Right: Real Role Switch Screenshot
  addMobileFrame(s, path.join(SHOTS, 'mob_role.png'), 9.95, 1.78, 4.82, {
    frameObjectName: '!!hero_phone',
    imgObjectName: '!!hero_screen',
    caption: 'Single Account Dual-Role Entry (/role)',
  });
}

// =========================================================================
// SLIDE 7: UX RESEARCH METHODOLOGY (Progressive 4-Step Flow + Rigor Split)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.canvas };
  addSlideHeader(
    s,
    'UX Research Methodology',
    'Structured discovery separating workspace facts from lab hypotheses.',
    7,
    { titleSize: 22 },
  );

  // Horizontal connecting progress line behind steps
  s.addShape(pptx.ShapeType.rect, {
    x: 1.6,
    y: 2.28,
    w: 10.1,
    h: 0.04,
    fill: { color: 'CBD5E1' },
    line: { color: 'CBD5E1', width: 0 },
  });

  const steps = [
    ['01', 'Secondary Audit', 'Audited Swiggy, BlaBlaCar India & Airbnb Help official patterns (Dec 2026) + internal heuristic review.', C.sapphire],
    ['02', 'Discovery Interviews', 'Planned 30-min structured interviews: 3 customers + 3 providers per category + 2 reviewers (20 total).', C.cyanDark],
    ['03', 'Bilingual Survey', 'Pilot bilingual survey with 5 users before scaling to 90 balanced responses testing ₹9 comprehension.', C.ridePurple],
    ['04', 'Moderated Task Labs', 'Observe EN/HI checkout, voice AI, silent-provider refund & Admin KYC verification after interviews.', C.emerald],
  ];

  steps.forEach(([n, t, d, col], idx) => {
    const sx = 0.65 + idx * 3.08;
    // Step circle node (animatable independently)
    s.addShape(pptx.ShapeType.ellipse, {
      x: sx + 1.12,
      y: 2.02,
      w: 0.56,
      h: 0.56,
      fill: { color: col },
      line: { color: 'FFFFFF', width: 2.5 },
      objectName: `meth_node_${idx + 1}`,
    });
    s.addText(n, {
      x: sx + 1.12,
      y: 2.02,
      w: 0.56,
      h: 0.56,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: 'FFFFFF',
      align: 'center',
      valign: 'middle',
      margin: 0,
    });

    s.addShape(pptx.ShapeType.roundRect, {
      x: sx,
      y: 2.75,
      w: 2.8,
      h: 1.98,
      rectRadius: 0.08,
      fill: { color: C.surface },
      line: { color: C.line, width: 1 },
      objectName: `meth_card_${idx + 1}`,
    });
    s.addText(t, {
      x: sx + 0.16,
      y: 2.9,
      w: 2.48,
      h: 0.34,
      fontFace: FONT,
      fontSize: 14,
      bold: true,
      color: C.ink,
      margin: 0,
    });
    s.addText(d, {
      x: sx + 0.16,
      y: 3.3,
      w: 2.48,
      h: 1.25,
      fontFace: FONT,
      fontSize: 11,
      color: C.ink2,
      margin: 0,
    });
  });

  // Bottom Evidence Separation Panels
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.65,
    y: 4.98,
    w: 5.85,
    h: 2.0,
    rectRadius: 0.08,
    fill: { color: C.emeraldTint },
    line: { color: 'BBF7D0', width: 1 },
  });
  s.addText('VALIDATED FACTS IN THIS WORKSPACE', {
    x: 0.88,
    y: 5.12,
    w: 5.4,
    h: 0.3,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: C.emerald,
    margin: 0,
  });
  s.addText(
    [
      { text: 'Architecture verified: shared accounts, 3 schemas, 2 payment purposes', options: { bullet: true, breakLine: true } },
      { text: 'Conflict flagged: ProviderCheckoutPage skips KYC before publish', options: { bullet: true, breakLine: true } },
      { text: 'Pricing drift logged: category plans ₹49–₹99 vs. ₹29 seed fallback', options: { bullet: true, breakLine: true } },
      { text: '12/12 Playwright E2E + 20/20 Vitest suites green across EN/HI flows', options: { bullet: true } },
    ],
    { x: 0.88, y: 5.46, w: 5.4, h: 1.4, fontFace: FONT, fontSize: 11, color: C.ink, paraSpaceAfter: 4, margin: 0 },
  );

  s.addShape(pptx.ShapeType.roundRect, {
    x: 6.82,
    y: 4.98,
    w: 5.86,
    h: 2.0,
    rectRadius: 0.08,
    fill: { color: C.amberTint },
    line: { color: 'FDE68A', width: 1 },
  });
  s.addText('RESEARCH ASSUMPTIONS PENDING FIELD STUDY', {
    x: 7.05,
    y: 5.12,
    w: 5.4,
    h: 0.3,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: C.amberDark,
    margin: 0,
  });
  s.addText(
    [
      { text: '0 external user interviews or field usability sessions run yet', options: { bullet: true, breakLine: true } },
      { text: 'Willingness to pay ₹9 before receiving a provider reply is untested', options: { bullet: true, breakLine: true } },
      { text: 'Seller sensitivity to paid core edits (₹25–₹49) needs pilot data', options: { bullet: true, breakLine: true } },
      { text: 'Proto-personas, pain points & KPIs remain research hypotheses', options: { bullet: true } },
    ],
    { x: 7.05, y: 5.46, w: 5.4, h: 1.4, fontFace: FONT, fontSize: 11, color: '78350F', paraSpaceAfter: 4, margin: 0 },
  );
}

// =========================================================================
// SLIDE 8: COMPETITOR ANALYSIS (Benchmark Table + Positioning Gap)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.surface };
  addSlideHeader(
    s,
    'Competitor Analysis (Secondary Review · Dec 2026)',
    'Incumbents optimize fulfillment; Raahi tests micro-fee introductions.',
    8,
    { titleSize: 22 },
  );

  const compRows = [
    [
      { text: 'Platform', options: { bold: true, color: 'FFFFFF', fill: { color: C.deepNavy } } },
      { text: 'Category Scope', options: { bold: true, color: 'FFFFFF', fill: { color: C.deepNavy } } },
      { text: 'Observed UX Pattern', options: { bold: true, color: 'FFFFFF', fill: { color: C.deepNavy } } },
      { text: 'Business Model', options: { bold: true, color: 'FFFFFF', fill: { color: C.deepNavy } } },
      { text: 'Raahi Experiment / Opportunity', options: { bold: true, color: 'FFFFFF', fill: { color: C.deepNavy } } },
    ],
    [
      { text: 'Swiggy', options: { bold: true, color: C.sapphire } },
      'Food Delivery',
      'Leads with delivery address, cart dispatch & instant ETA',
      'Commission + delivery fee per order',
      'Home-cooked pickup/neighbourhood meals; explicit non-delivery disclosure pre-unlock',
    ],
    [
      { text: 'BlaBlaCar India', options: { bold: true, color: C.ridePurple } },
      'Intercity Rides',
      'Starts with From → To route, travel date & passenger seat count',
      'Per-seat booking coordination',
      'Lead Ride discovery with route stops + seat/baggage transparency at ₹9 contact fee',
    ],
    [
      { text: 'Airbnb India', options: { bold: true, color: C.stayPink } },
      'Stays & Rooms',
      'Post-reservation check-in instructions & host house manuals',
      'Guest + host booking service fee',
      'Compare monthly rent + deposit upfront; clearly distinguish paid enquiry from booking',
    ],
    [
      { text: 'WhatsApp / Brokers', options: { bold: true, color: C.ink2 } },
      'All Local Needs',
      'Unstructured chats, repeated broadcasts, zero privacy guardrails',
      'Brokerage (~50%–100% rent) or free',
      'Structured category filters, PII blur pre-payment, verified docs & refund recourse',
    ],
    [
      { text: 'Raahi (Target)', options: { bold: true, color: C.emerald, fill: { color: C.emeraldTint } } },
      { text: 'Food · Ride · Stay', options: { fill: { color: C.emeraldTint } } },
      { text: 'Single neighbourhood utility with voice AI & ₹9 unlock', options: { fill: { color: C.emeraldTint } } },
      { text: '₹9 unlock + ₹29–₹99 listing fee', options: { bold: true, fill: { color: C.emeraldTint } } },
      { text: 'Win on direct zero-commission pricing while preventing reservation misreading', options: { fill: { color: C.emeraldTint } } },
    ],
  ];

  s.addTable(compRows, {
    x: 0.65,
    y: 1.72,
    w: 12.03,
    colW: [1.85, 1.7, 3.05, 2.15, 3.28],
    fontFace: FONT,
    fontSize: 11,
    color: C.ink,
    border: { type: 'solid', color: C.line, pt: 0.75 },
    fill: { color: C.surface },
    margin: [8, 9, 8, 9],
    valign: 'middle',
  });

  // Bottom analytical callout
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.65,
    y: 5.95,
    w: 12.03,
    h: 1.0,
    rectRadius: 0.08,
    fill: { color: C.tintBlue },
    line: { color: 'BFDBFE', width: 1 },
  });
  s.addText('EVIDENCE NOTE:', {
    x: 0.9,
    y: 6.1,
    w: 1.5,
    h: 0.28,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    color: C.sapphire,
    margin: 0,
  });
  s.addText(
    'Competitor findings above reflect official product patterns reviewed on 17 Dec 2026 (swiggy.com, blablacar.in, airbnb.co.in). They inform Raahi UX hypotheses—they do not establish local adoption or conversion volume.',
    {
      x: 2.38,
      y: 6.08,
      w: 10.05,
      h: 0.74,
      fontFace: FONT,
      fontSize: 11.5,
      color: C.ink2,
      valign: 'middle',
      margin: 0,
    },
  );
}

// =========================================================================
// SLIDE 9: PROTO-PERSONAS (Three Dyad Strips with Real Portraits)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.canvas };
  addSlideHeader(
    s,
    'Proto-Personas · Provisional Profiles',
    'Paired customer & provider archetypes for interviews.',
    9,
    { titleW: 8.4 },
  );
  addBadge(s, 'PROVISIONAL · NO PARTICIPANT DATA', 9.28, 0.78, 3.4, C.amberTint, C.amberDark);

  const dyads = [
    {
      cat: 'FOOD DYAD',
      color: C.sapphire,
      tint: C.tintBlue,
      custImg: path.join(ASSETS, 'avatars/user-aarav.jpg'),
      provImg: path.join(ASSETS, 'providers/provider-meera.jpg'),
      custTitle: 'Aarav · Daily Meal Seeker',
      custDesc: 'Needs affordable homemade lunch before work shift; checks spice, allergens & prep time quickly.',
      provTitle: 'Meera · Home Kitchen Cook',
      provDesc: 'Sells 15–20 tiffins/day; needs 1-tap portion updates so sold-out meals avoid wasted ₹9 unlocks.',
      jtbd: 'Test Scenario: Sold-out meal + allergen warning comprehension before unlock.',
    },
    {
      cat: 'RIDE DYAD',
      color: C.ridePurple,
      tint: C.rideTint,
      custImg: path.join(ASSETS, 'avatars/user-aarav.jpg'),
      provImg: path.join(ASSETS, 'providers/provider-rohan.jpg'),
      custTitle: 'Deadline Commuter',
      custDesc: 'Travels Indore–Bhopal with baggage; verifies pickup landmark, departure hour & verified driver badge.',
      provTitle: 'Rohan · Verified Car Owner',
      provDesc: 'Adjusts vacant seats freely while avoiding premature home-street exposure until genuine contact.',
      jtbd: 'Test Scenario: Route stop clarity + seat change mid-day.',
    },
    {
      cat: 'STAY DYAD',
      color: C.stayPink,
      tint: C.stayTint,
      custImg: path.join(ASSETS, 'avatars/user-aarav.jpg'),
      provImg: path.join(ASSETS, 'providers/provider-sunita.jpg'),
      custTitle: 'City Newcomer / Student',
      custDesc: 'Compares monthly rent, security deposit, rules & furnishings before paying to schedule an in-person visit.',
      provTitle: 'Sunita · Residential Host',
      provDesc: 'Shares Society NOC securely for review; seeks pre-qualified tenant enquiries over casual calls.',
      jtbd: 'Test Scenario: Upfront deposit clarity + paid enquiry expectations.',
    },
  ];

  dyads.forEach((d, idx) => {
    const ry = 1.72 + idx * 1.76;
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: ry,
      w: 12.03,
      h: 1.56,
      rectRadius: 0.09,
      fill: { color: C.surface },
      line: { color: C.line, width: 1 },
      objectName: `persona_dyad_${idx + 1}`,
    });
    // Left vertical tag strip
    s.addShape(pptx.ShapeType.rect, {
      x: 0.65,
      y: ry,
      w: 0.12,
      h: 1.56,
      fill: { color: d.color },
      line: { color: d.color, width: 0 },
    });

    // Customer Avatar (real portrait on Food dyad; distinct semantic vector initial badges on Ride & Stay dyads)
    if (idx === 0) {
      s.addImage({
        path: d.custImg,
        x: 0.95,
        y: ry + 0.22,
        w: 0.84,
        h: 0.84,
        sizing: { type: 'cover', w: 0.84, h: 0.84 },
        rounding: true,
      });
    } else {
      const custInit = idx === 1 ? 'DC' : 'CN';
      s.addShape(pptx.ShapeType.ellipse, {
        x: 0.95,
        y: ry + 0.22,
        w: 0.84,
        h: 0.84,
        fill: { color: d.tint },
        line: { color: d.color, width: 1.5 },
      });
      s.addText(custInit, {
        x: 0.95,
        y: ry + 0.22,
        w: 0.84,
        h: 0.84,
        fontFace: FONT,
        fontSize: 18,
        bold: true,
        color: d.color,
        align: 'center',
        valign: 'middle',
        margin: 0,
      });
    }
    s.addText(d.custTitle, {
      x: 1.94,
      y: ry + 0.18,
      w: 3.1,
      h: 0.28,
      fontFace: FONT,
      fontSize: 13.5,
      bold: true,
      color: C.ink,
      margin: 0,
    });
    s.addText(d.custDesc, {
      x: 1.94,
      y: ry + 0.48,
      w: 3.25,
      h: 0.72,
      fontFace: FONT,
      fontSize: 10.5,
      color: C.ink2,
      margin: 0,
    });

    // Center divider + Provider Avatar + Copy
    s.addShape(pptx.ShapeType.rect, {
      x: 5.38,
      y: ry + 0.2,
      w: 0.012,
      h: 1.12,
      fill: { color: C.line },
      line: { color: C.line, width: 0 },
    });
    s.addImage({
      path: d.provImg,
      x: 5.62,
      y: ry + 0.22,
      w: 0.84,
      h: 0.84,
      sizing: { type: 'cover', w: 0.84, h: 0.84 },
      rounding: true,
    });
    s.addText(d.provTitle, {
      x: 6.62,
      y: ry + 0.18,
      w: 3.1,
      h: 0.28,
      fontFace: FONT,
      fontSize: 13.5,
      bold: true,
      color: d.color,
      margin: 0,
    });
    s.addText(d.provDesc, {
      x: 6.62,
      y: ry + 0.48,
      w: 3.25,
      h: 0.72,
      fontFace: FONT,
      fontSize: 10.5,
      color: C.ink2,
      margin: 0,
    });

    // Right Validation Focus Pill
    s.addShape(pptx.ShapeType.roundRect, {
      x: 10.02,
      y: ry + 0.22,
      w: 2.45,
      h: 1.1,
      rectRadius: 0.07,
      fill: { color: d.tint },
      line: { color: d.tint, width: 0 },
    });
    addBadge(s, d.cat, 10.16, ry + 0.32, 1.1, d.color, 'FFFFFF');
    s.addText(d.jtbd, {
      x: 10.16,
      y: ry + 0.68,
      w: 2.18,
      h: 0.56,
      fontFace: FONT,
      fontSize: 9.8,
      bold: true,
      color: C.ink,
      margin: 0,
    });
  });
}

// =========================================================================
// SLIDE 10: INFORMATION ARCHITECTURE (100% Native Editable Sitemap Diagram)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.surface };
  addSlideHeader(
    s,
    'Information Architecture · AppRouter.tsx',
    'Unified multi-surface route tree serving Customers, Providers, and Admins.',
    10,
  );

  // Root Node
  s.addShape(pptx.ShapeType.roundRect, {
    x: 5.15,
    y: 1.66,
    w: 3.03,
    h: 0.58,
    rectRadius: 0.08,
    fill: { color: C.deepNavy },
    line: { color: C.deepNavy, width: 0 },
    objectName: 'ia_root',
  });
  s.addText('Raahi Platform (React Router v7)', {
    x: 5.15,
    y: 1.66,
    w: 3.03,
    h: 0.58,
    fontFace: FONT,
    fontSize: 13,
    bold: true,
    color: 'FFFFFF',
    align: 'center',
    valign: 'middle',
    margin: 0,
  });

  // Trunk vertical + Horizontal branch bus (pure editable connectors)
  s.addShape(pptx.ShapeType.rect, {
    x: 6.66,
    y: 2.24,
    w: 0.02,
    h: 0.34,
    fill: { color: '94A3B8' },
    line: { color: '94A3B8', width: 0 },
  });
  s.addShape(pptx.ShapeType.rect, {
    x: 1.78,
    y: 2.58,
    w: 9.78,
    h: 0.02,
    fill: { color: '94A3B8' },
    line: { color: '94A3B8', width: 0 },
  });

  const branches = [
    {
      title: 'Entry & Auth',
      color: C.cyanDark,
      tint: C.cyanTint,
      nodes: ['/splash', '/onboarding (3D cards)', '/language (EN / HI)', '/role (User / Provider)', '/location & /categories', '/auth & /setup', '/complete-profile'],
    },
    {
      title: 'Customer (/app)',
      color: C.sapphire,
      tint: C.tintBlue,
      nodes: ['/app · /food · /ride · /stay', '/app/search (filters + map)', '/app/saved (bookmarks)', '/app/listings/:id (blur PII)', '/app/checkout/:id (₹9 UPI)', 'Revealed Call + WA + Chat'],
    },
    {
      title: 'Provider (/provider)',
      color: C.ridePurple,
      tint: C.rideTint,
      nodes: ['/provider (KPI + 3-step)', '/provider/verification (KYC)', '/provider/services/new/*', '4-Step Wizard + Voice AI', '/provider/checkout/:id', 'Manage · Availability · Renew'],
    },
    {
      title: 'Shared Utilities',
      color: C.amberDark,
      tint: C.amberTint,
      nodes: ['/messages (Realtime thread)', '/wallet & /wallet/add', '/payments (Receipts/Refund)', '/account/refer (₹100 gift)', '/account/privacy (Granular)', '/account/support & Help'],
    },
    {
      title: 'Admin (/admin-portal)',
      color: C.emerald,
      tint: C.emeraldTint,
      nodes: ['2FA Login + RBAC Guard', 'Overview & Analytics', 'Customers & Providers', 'Document-first KYC Review', 'Listings, Unlocks & Reviews', '3-Panel Support & Reports'],
    },
  ];

  branches.forEach((b, i) => {
    const bx = 0.65 + i * 2.45;
    const centerX = bx + 1.12;
    // Vertical drop stem
    s.addShape(pptx.ShapeType.rect, {
      x: centerX,
      y: 2.58,
      w: 0.02,
      h: 0.24,
      fill: { color: '94A3B8' },
      line: { color: '94A3B8', width: 0 },
    });
    // Branch header pill
    s.addShape(pptx.ShapeType.roundRect, {
      x: bx,
      y: 2.82,
      w: 2.25,
      h: 0.46,
      rectRadius: 0.07,
      fill: { color: b.color },
      line: { color: b.color, width: 0 },
      objectName: `ia_branch_${i + 1}`,
    });
    s.addText(b.title, {
      x: bx,
      y: 2.82,
      w: 2.25,
      h: 0.46,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: 'FFFFFF',
      align: 'center',
      valign: 'middle',
      margin: 0,
    });

    // Editable child leaf route pills
    b.nodes.forEach((node, ni) => {
      const ny = 3.44 + ni * 0.56;
      s.addShape(pptx.ShapeType.roundRect, {
        x: bx,
        y: ny,
        w: 2.25,
        h: 0.44,
        rectRadius: 0.06,
        fill: { color: b.tint },
        line: { color: C.line, width: 0.75 },
        objectName: `ia_leaf_${i + 1}_${ni + 1}`,
      });
      s.addText(node, {
        x: bx + 0.08,
        y: ny,
        w: 2.09,
        h: 0.44,
        fontFace: FONT,
        fontSize: 9.8,
        bold: true,
        color: C.ink,
        align: 'center',
        valign: 'middle',
        margin: 0,
      });
    });
  });
}

// =========================================================================
// SLIDE 11: CUSTOMER USER FLOW (Progressive Diagram + Live MP4 Demo)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.canvas };
  addSlideHeader(
    s,
    'Customer User Flow & MP4 Walkthrough',
    'Guest-first discovery leading smoothly into the ₹9 verified contact unlock.',
    11,
  );

  // Left progressive flowchart (6 editable horizontal-to-grid sequential blocks with arrows)
  const cSteps = [
    ['1. Language & Role', 'Select EN/हिन्दी + User role (/language -> /role) without forced sign-in gate.', C.cyanTint, C.cyanDark],
    ['2. Browse & Filter', 'Explore Food, Ride, or Stay with distance, voice AI search & map toggle.', C.tintBlue, C.sapphire],
    ['3. Blurred Preview', 'Inspect photos & rules on /listings/:id while PII stays safely blurred.', C.surface, C.ink],
    ['4. Sticky OTP Login', 'Frictionless modal mobile OTP verifies identity and returns cleanly to listing.', C.amberTint, C.amberDark],
    ['5. Pay ₹9 Unlock', 'Mock UPI / Wallet / Card checkout checks duplicate grants to prevent double charge.', C.emeraldTint, C.emerald],
    ['6. Contact & Chat', 'Instant access to mobile, WhatsApp, exact address & persistent in-app chat.', C.sapphire, 'FFFFFF'],
  ];

  cSteps.forEach(([title, desc, fillCol, textCol], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = 0.65 + col * 4.45;
    const sy = 1.72 + row * 1.44;
    const isSolid = fillCol === C.sapphire;

    s.addShape(pptx.ShapeType.roundRect, {
      x: sx,
      y: sy,
      w: 4.05,
      h: 1.12,
      rectRadius: 0.08,
      fill: { color: fillCol },
      line: { color: isSolid ? C.sapphire : C.line, width: 1 },
      objectName: `cust_step_${idx + 1}`,
    });
    s.addText(title, {
      x: sx + 0.18,
      y: sy + 0.12,
      w: 3.7,
      h: 0.3,
      fontFace: FONT,
      fontSize: 13.5,
      bold: true,
      color: isSolid ? 'FFFFFF' : textCol,
      margin: 0,
    });
    s.addText(desc, {
      x: sx + 0.18,
      y: sy + 0.44,
      w: 3.7,
      h: 0.56,
      fontFace: FONT,
      fontSize: 10.5,
      color: isSolid ? 'E0E7FF' : C.ink2,
      margin: 0,
    });

    // Connector arrow between col 0 -> col 1
    if (col === 0) {
      s.addShape(pptx.ShapeType.rightArrow, {
        x: sx + 4.13,
        y: sy + 0.44,
        w: 0.24,
        h: 0.22,
        fill: { color: '94A3B8' },
        line: { color: '94A3B8', width: 0 },
        objectName: `cust_arrow_${row + 1}`,
      });
    }
  });

  // Exception / Recovery Branch Strip below steps
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.65,
    y: 6.12,
    w: 8.5,
    h: 0.88,
    rectRadius: 0.08,
    fill: { color: C.roseTint },
    line: { color: 'FECACA', width: 1 },
    objectName: 'cust_recovery_branch',
  });
  s.addText('NO-REPLY & REFUND RECOVERY PATH:', {
    x: 0.88,
    y: 6.2,
    w: 4.5,
    h: 0.26,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    color: C.rose,
    margin: 0,
  });
  s.addText(
    'Unresponsive provider -> Customer opens Transaction Details -> Submits reason -> Admin verifies audit -> Full ₹9 refund revokes access & restores balance.',
    {
      x: 0.88,
      y: 6.46,
      w: 8.05,
      h: 0.46,
      fontFace: FONT,
      fontSize: 10.8,
      color: C.ink,
      margin: 0,
    },
  );

  // Right: Real Embedded MP4 Application Video inside Mobile Device Mockup
  addMobileVideoFrame(
    s,
    path.join(VIDS, 'customer_unlock_journey.mp4'),
    path.join(SHOTS, 'mob_checkout_unlock.png'),
    9.98,
    1.78,
    4.78,
    {
      frameObjectName: '!!video_phone',
      videoObjectName: 'customer_journey_mp4',
      caption: 'LIVE MP4: Guest Browse -> ₹9 Pay -> Unlock',
    },
  );
}

// =========================================================================
// SLIDE 12: SERVICE PROVIDER USER FLOW (Flowchart + AI Wizard MP4 Video)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.surface };
  addSlideHeader(
    s,
    'Service Provider Flow & AI Wizard Demo',
    'Voice AI reduces listing friction while revealing a pre-pilot KYC gap.',
    12,
    { titleSize: 22 },
  );

  // Left: Embedded MP4 Video of Provider AI Wizard! (Alternating side from Slide 11 for rhythm!)
  addMobileVideoFrame(
    s,
    path.join(VIDS, 'provider_ai_listing.mp4'),
    path.join(SHOTS, 'mob_provider_wizard.png'),
    1.05,
    1.78,
    4.78,
    {
      frameObjectName: '!!video_phone',
      videoObjectName: 'provider_journey_mp4',
      caption: 'LIVE MP4: Provider Dashboard -> Rahi AI Intake',
    },
  );

  // Right Column: Progressive 5-Step Vertical Flow
  const pSteps = [
    ['01  Role Preview & Auth', 'Preview 3-step journey card on /provider; adding a service triggers OTP + profile check.', C.sapphire],
    ['02  Category Selection & Forms', 'Choose Food / Ride / Stay. Complete structured 4-step mobile wizard or draft save.', C.ridePurple],
    ['03  Bilingual Voice AI Assistant', 'Tap "Add with AI": speaks EN or HI prompts ("Poha", "30 rupaye", "20 plate") directly into form fields.', C.cyanDark],
    ['04  KYC Upload Track', 'Category rules enforce Aadhaar + FSSAI (Food), DL/RC (Ride), or Society NOC (Stay).', C.amberDark],
    ['05  Publish Fee Checkout & Manage', 'Pay ₹29 (₹49–₹99 plan schedule); edit availability free and track views/unlocks live.', C.emerald],
  ];

  pSteps.forEach(([title, desc, col], idx) => {
    const sy = 1.72 + idx * 0.96;
    s.addShape(pptx.ShapeType.roundRect, {
      x: 4.15,
      y: sy,
      w: 8.53,
      h: 0.8,
      rectRadius: 0.08,
      fill: { color: C.canvas },
      line: { color: C.line, width: 1 },
      objectName: `prov_step_${idx + 1}`,
    });
    s.addShape(pptx.ShapeType.rect, {
      x: 4.15,
      y: sy,
      w: 0.12,
      h: 0.8,
      fill: { color: col },
      line: { color: col, width: 0 },
    });
    s.addText(title, {
      x: 4.44,
      y: sy + 0.08,
      w: 8.0,
      h: 0.26,
      fontFace: FONT,
      fontSize: 13,
      bold: true,
      color: col,
      margin: 0,
    });
    s.addText(desc, {
      x: 4.44,
      y: sy + 0.36,
      w: 8.0,
      h: 0.36,
      fontFace: FONT,
      fontSize: 10.5,
      color: C.ink2,
      margin: 0,
    });
  });

  // Explicit Architecture Risk Callout (Validated Conflict!)
  s.addShape(pptx.ShapeType.roundRect, {
    x: 4.15,
    y: 6.52,
    w: 8.53,
    h: 0.52,
    rectRadius: 0.06,
    fill: { color: C.roseTint },
    line: { color: 'FECACA', width: 1 },
  });
  s.addText(
    'VALIDATED AUDIT FINDING:  ProviderCheckoutPage currently allows immediate activation while KYC is pending. Pre-pilot fix must gate live discovery on Admin KYC approval.',
    {
      x: 4.32,
      y: 6.54,
      w: 8.2,
      h: 0.48,
      fontFace: FONT,
      fontSize: 10.2,
      bold: true,
      color: C.rose,
      valign: 'middle',
      margin: 0,
    },
  );
}

// =========================================================================
// SLIDE 13: APPLICATION UI SHOWCASE (4-Screen Craft Strip + Callouts)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.deepNavy };
  addSlideHeader(
    s,
    'Application UI Showcase',
    'High-craft mobile flows balancing trust clarity, privacy & delight.',
    13,
    { dark: true },
  );

  const screens = [
    {
      file: path.join(SHOTS, 'mob_listing_locked.png'),
      title: '1. PII Blur Pre-Unlock',
      sub: 'Street address redacted until login & ₹9 unlock',
      tag: 'PRIVACY FIRST',
    },
    {
      file: path.join(SHOTS, 'mob_checkout_unlock.png'),
      title: '2. Explicit ₹9 Checkout',
      sub: 'UPI / Card / Wallet with clear access boundary',
      tag: 'FEE CLARITY',
    },
    {
      file: path.join(SHOTS, 'mob_listing_unlocked.png'),
      title: '3. Unlocked Contact',
      sub: 'Verified Call, Chat & Reviews post entitlement',
      tag: 'TRUST LOOP',
    },
    {
      file: path.join(SHOTS, 'mob_refer_earn.png'),
      title: '4. ₹100 Refer & Earn',
      sub: 'Royal sapphire gift art + anti-self-referral guard',
      tag: 'VIRAL GROWTH',
    },
  ];

  screens.forEach((sc, i) => {
    const px = 0.88 + i * 3.05;
    addBadge(s, sc.tag, px + 0.16, 1.66, 1.55, '1E3A8A', '67E8F9');
    addMobileFrame(s, sc.file, px, 2.2, 4.02, {
      frameObjectName: `ui_frame_${i + 1}`,
      imgObjectName: `ui_shot_${i + 1}`,
      darkBg: true,
    });
    s.addText(sc.title, {
      x: px - 0.25,
      y: 6.46,
      w: 2.38,
      h: 0.28,
      fontFace: FONT,
      fontSize: 12.5,
      bold: true,
      color: 'FFFFFF',
      align: 'center',
      margin: 0,
    });
    s.addText(sc.sub, {
      x: px - 0.28,
      y: 6.75,
      w: 2.44,
      h: 0.42,
      fontFace: FONT,
      fontSize: 9.8,
      color: 'CBD5E1',
      align: 'center',
      margin: 0,
    });
  });
}

// =========================================================================
// SLIDE 14: ADMIN PORTAL & TRUST MANAGEMENT (Desktop + MP4 + Native Chart)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.canvas };
  addSlideHeader(
    s,
    'Admin Portal & Trust Governance',
    'Operations workspace uniting KYC verification, revenue & support.',
    14,
    { titleSize: 22 },
  );

  // Left Upper: Browser Frame with Embedded MP4 Admin Operations Video!
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.65,
    y: 1.68,
    w: 7.45,
    h: 4.35,
    rectRadius: 0.1,
    fill: { color: C.ink },
    line: { color: '334155', width: 1.2 },
    shadow: { type: 'outer', blur: 10, offset: 3, angle: 45, opacity: 0.16, color: '0F172A' },
  });
  // Browser top dots
  ['EF4444', 'F59E0B', '22C55E'].forEach((dc, di) => {
    s.addShape(pptx.ShapeType.ellipse, {
      x: 0.85 + di * 0.18,
      y: 1.78,
      w: 0.1,
      h: 0.1,
      fill: { color: dc },
      line: { color: dc, width: 0 },
    });
  });
  s.addText('localhost:5173/admin-portal/dashboard · Live MP4 Recording', {
    x: 1.5,
    y: 1.74,
    w: 5.5,
    h: 0.18,
    fontFace: FONT,
    fontSize: 9.5,
    color: '94A3B8',
    margin: 0,
  });
  s.addMedia({
    type: 'video',
    path: path.join(VIDS, 'admin_portal_ops.mp4'),
    cover: toBase64Png(path.join(SHOTS, 'adm_dashboard.png')),
    x: 0.77,
    y: 1.98,
    w: 7.21,
    h: 3.93,
    objectName: 'admin_portal_mp4',
  });

  // Left Lower: 2 Crisp Admin Module Thumbnails (KYC Workspace & Support Inbox)
  s.addImage({
    path: path.join(SHOTS, 'adm_verifications.png'),
    x: 0.65,
    y: 6.14,
    w: 2.35,
    h: 1.08,
    sizing: { type: 'cover', w: 2.35, h: 1.08 },
  });
  s.addImage({
    path: path.join(SHOTS, 'adm_support.png'),
    x: 3.15,
    y: 6.14,
    w: 2.35,
    h: 1.08,
    sizing: { type: 'cover', w: 2.35, h: 1.08 },
  });
  s.addShape(pptx.ShapeType.roundRect, {
    x: 5.65,
    y: 6.14,
    w: 2.45,
    h: 1.08,
    rectRadius: 0.08,
    fill: { color: C.deepNavy },
    line: { color: C.deepNavy, width: 0 },
  });
  s.addText('STRICT GOVERNANCE RULES\n• 2FA + RBAC role enforcement\n• Masked Aadhaar & no fake scans\n• Refund revokes unlock grant', {
    x: 5.77,
    y: 6.2,
    w: 2.25,
    h: 0.96,
    fontFace: FONT,
    fontSize: 9.5,
    color: 'E0F2FE',
    valign: 'middle',
    margin: 0,
  });

  // Right Panel: Editable Native PptxGenJS Bar Chart of Audited Unlock Funnel
  s.addShape(pptx.ShapeType.roundRect, {
    x: 8.32,
    y: 1.68,
    w: 4.36,
    h: 3.65,
    rectRadius: 0.1,
    fill: { color: C.surface },
    line: { color: C.line, width: 1 },
  });
  s.addText('Unlock Conversion Funnel (Seed Telemetry)', {
    x: 8.5,
    y: 1.8,
    w: 4.0,
    h: 0.3,
    fontFace: FONT,
    fontSize: 12.5,
    bold: true,
    color: C.ink,
    margin: 0,
  });
  s.addChart(
    pptx.ChartType.bar,
    [
      {
        name: 'Events',
        labels: ['Views', 'Get Details', 'Initiated', 'Unlocked'],
        values: [6859, 1633, 1302, 1103],
      },
    ],
    {
      x: 8.44,
      y: 2.15,
      w: 4.12,
      h: 3.05,
      barDir: 'bar',
      chartColors: [C.sapphire],
      showLegend: false,
      showValue: true,
      dataLabelFontSize: 10,
      dataLabelColor: C.ink,
      valAxisHidden: true,
      catAxisLabelFontSize: 10,
      catAxisLabelColor: C.ink2,
      catGridLine: { style: 'none' },
      valGridLine: { color: C.line, width: 0.5 },
    },
  );

  // Right Lower Guardrail Cards
  const adminCards = [
    ['16.1% Demo Funnel Rate', '1,103 paid unlocks from 6,859 listing views; pending & failed attempts excluded from revenue.', C.tintBlue, C.sapphire],
    ['Refined Trust Modules', 'Document-first KYC split viewer, icon-driven listing moderation & 3-panel Support inbox.', C.emeraldTint, C.emerald],
  ];
  adminCards.forEach(([h, d, bg, fg], i) => {
    const ay = 5.48 + i * 0.92;
    s.addShape(pptx.ShapeType.roundRect, {
      x: 8.32,
      y: ay,
      w: 4.36,
      h: 0.82,
      rectRadius: 0.08,
      fill: { color: bg },
      line: { color: bg, width: 0 },
    });
    s.addText(h, {
      x: 8.48,
      y: ay + 0.08,
      w: 4.05,
      h: 0.24,
      fontFace: FONT,
      fontSize: 11.5,
      bold: true,
      color: fg,
      margin: 0,
    });
    s.addText(d, {
      x: 8.48,
      y: ay + 0.34,
      w: 4.05,
      h: 0.42,
      fontFace: FONT,
      fontSize: 9.8,
      color: C.ink2,
      margin: 0,
    });
  });
}

// =========================================================================
// SLIDE 15: PRODUCT ROADMAP & CLOSING (4-Phase Horizon + Deep Sapphire Close)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.surface };
  addSlideHeader(
    s,
    'Product Roadmap & Pilot Readiness',
    'Evidence-gated progression from research discovery to neighbourhood launch.',
    15,
  );

  // Horizontal roadmap timeline bar
  s.addShape(pptx.ShapeType.rect, {
    x: 1.5,
    y: 2.02,
    w: 10.3,
    h: 0.05,
    fill: { color: C.sapphire },
    line: { color: C.sapphire, width: 0 },
  });

  const phases = [
    ['PHASE 1 · NOW', 'UX Research & Copy Clarity', ['Run 20 interviews + 90 bilingual surveys', 'Test unaided ₹9 access comprehension', 'Clarify free vs. paid edit expectations'], C.sapphire, C.tintBlue],
    ['PHASE 2 · NEXT', 'Server Security & Safeguards', ['Server-side OTP, OAuth2 & RBAC APIs', 'Enforce KYC gate pre-publish checkout', 'Razorpay/UPI webhooks & encrypted docs'], C.ridePurple, C.rideTint],
    ['PHASE 3 · PILOT', 'Single-Locality Indore Launch', ['WebSockets chat + FCM push notifications', 'Measure useful reply rate within 24h', 'Audit stale stock, seats & refund ratio'], C.cyanDark, C.cyanTint],
    ['PHASE 4 · EXPAND', 'Conditional Multi-City Scale', ['Expand localities after repeatable replies', 'Evaluate reservation demand via evidence', 'Automate FSSAI / Parivahan checks'], C.emerald, C.emeraldTint],
  ];

  phases.forEach(([badge, title, items, col, bg], i) => {
    const px = 0.65 + i * 3.08;
    // Phase milestone dot
    s.addShape(pptx.ShapeType.ellipse, {
      x: px + 1.24,
      y: 1.88,
      w: 0.32,
      h: 0.32,
      fill: { color: col },
      line: { color: 'FFFFFF', width: 2 },
      objectName: `roadmap_dot_${i + 1}`,
    });

    s.addShape(pptx.ShapeType.roundRect, {
      x: px,
      y: 2.34,
      w: 2.8,
      h: 2.52,
      rectRadius: 0.08,
      fill: { color: bg },
      line: { color: C.line, width: 0.75 },
      objectName: `roadmap_card_${i + 1}`,
    });
    addBadge(s, badge, px + 0.16, 2.48, 1.35, col, 'FFFFFF');
    s.addText(title, {
      x: px + 0.16,
      y: 2.88,
      w: 2.48,
      h: 0.48,
      fontFace: FONT,
      fontSize: 13.5,
      bold: true,
      color: C.ink,
      margin: 0,
    });
    s.addText(
      items.map((it) => ({ text: it, options: { bullet: true, breakLine: true } })),
      {
        x: px + 0.16,
        y: 3.44,
        w: 2.48,
        h: 1.3,
        fontFace: FONT,
        fontSize: 10.5,
        color: C.ink2,
        paraSpaceAfter: 6,
        margin: 0,
      },
    );
  });

  // Deep Sapphire Closing Brand Band
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.65,
    y: 5.15,
    w: 12.03,
    h: 1.88,
    rectRadius: 0.12,
    fill: { color: C.deepNavy },
    line: { color: C.deepNavy, width: 0 },
  });
  s.addImage({
    path: path.join(LOGOS, 'rahi-icon-white.png'),
    x: 1.05,
    y: 5.65,
    w: 0.85,
    h: 0.85,
    sizing: { type: 'contain', w: 0.85, h: 0.85 },
  });
  s.addText('Raahi — A Helping Hand', {
    x: 2.15,
    y: 5.48,
    w: 6.2,
    h: 0.5,
    fontFace: FONT,
    fontSize: 26,
    bold: true,
    color: 'FFFFFF',
    margin: 0,
  });
  s.addText(
    'Hyperlocal discovery powered by honest pricing, bilingual inclusion & verifiable community trust.',
    {
      x: 2.15,
      y: 6.04,
      w: 6.5,
      h: 0.55,
      fontFace: FONT,
      fontSize: 13.5,
      color: 'CBD5E1',
      margin: 0,
    },
  );
  addBadge(s, 'NEXT MILESTONE: FIELD RESEARCH PILOT', 9.0, 5.9, 3.35, C.amber, C.ink);
}

await pptx.writeFile({ fileName: OUT_PPTX });
console.log('GENERATED_PPTX=' + OUT_PPTX);
