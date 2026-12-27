import fs from 'node:fs';
import path from 'node:path';
import PptxGenJS from 'pptxgenjs';

const ROOT = 'e:/Rahi App';
const PRES = 'e:/Rahi App/presentation';
const BRAND = path.join(PRES, '_brand_v2');
const SHOTS = path.join(PRES, 'screenshots');
const VIDS = path.join(PRES, 'videos');
const ASSETS = path.join(ROOT, 'public/assets');
const OUT_PPTX = path.join(PRES, 'Raahi_Stakeholder_Presentation_V2.pptx');

const toBase64Png = (imgPath) =>
  `data:image/png;base64,${fs.readFileSync(imgPath).toString('base64')}`;

// Clean Raahi Design Tokens
const C = {
  sapphire: '1E3A8A',
  brandMarkBlue: '233688',
  deepNavy: '0F1E4A',
  cyan: '06B6D4',
  cyanDark: '0E7490',
  cyanTint: 'ECFEFF',
  amber: 'F59E0B',
  amberDark: 'B45309',
  amberTint: 'FFFBEB',
  emerald: '15803D',
  emeraldTint: 'ECFDF5',
  ridePurple: '7C3AED',
  rideTint: 'F5F3FF',
  stayPink: 'DB2777',
  stayTint: 'FDF2F8',
  canvas: 'F8FAFC',
  surface: 'FFFFFF',
  tintBlue: 'EFF6FF',
  ink: '0F172A',
  ink2: '334155',
  muted: '64748B',
  line: 'E2E8F0',
};

const FONT = 'Segoe UI';

const pptx = new PptxGenJS();
pptx.defineLayout({ name: 'RAAHI_KEYNOTE_16x9', width: 13.333, height: 7.5 });
pptx.layout = 'RAAHI_KEYNOTE_16x9';
pptx.author = 'Raahi Design Team';
pptx.company = 'Raahi';
pptx.title = 'Raahi — Har Kadam, Aapke Saath.';
pptx.subject = 'Stakeholder Product & UX Presentation';

function addEditorialHeader(slide, section, title, pageNum, opts = {}) {
  const dark = Boolean(opts.dark);
  slide.addImage({
    path: path.join(BRAND, dark ? 'raahi_mark_white.png' : 'raahi_mark_blue.png'),
    x: 0.72,
    y: 0.42,
    w: 0.24,
    h: 0.28,
    sizing: { type: 'contain', w: 0.24, h: 0.28 },
    objectName: '!!raahi_logo',
  });
  slide.addText(section.toUpperCase(), {
    x: 1.08,
    y: 0.42,
    w: 6.5,
    h: 0.28,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    charSpacing: 1.8,
    color: dark ? '93C5FD' : C.sapphire,
    valign: 'middle',
    margin: 0,
    objectName: '!!eyebrow',
  });
  slide.addText(`${String(pageNum).padStart(2, '0')} / 15`, {
    x: 11.4,
    y: 0.42,
    w: 1.21,
    h: 0.28,
    fontFace: FONT,
    fontSize: 11,
    bold: true,
    color: dark ? '94A3B8' : C.muted,
    align: 'right',
    valign: 'middle',
    margin: 0,
  });
  slide.addText(title, {
    x: 0.72,
    y: 0.78,
    w: 11.89,
    h: 0.68,
    fontFace: FONT,
    fontSize: opts.titleSize ?? 32,
    bold: true,
    color: dark ? 'FFFFFF' : C.ink,
    valign: 'top',
    margin: 0,
    objectName: '!!slide_title',
  });
  slide.addShape(pptx.ShapeType.rect, {
    x: 0.72,
    y: 1.54,
    w: 11.89,
    h: 0.012,
    fill: { color: dark ? '1E3A8A' : C.line },
    line: { color: dark ? '1E3A8A' : C.line, width: 0 },
  });
}

function addDeviceMockup(slide, imgPath, x, y, h, opts = {}) {
  const screenW = h * (393 / 852);
  const padX = opts.thin ? 0.07 : 0.1;
  const padY = opts.thin ? 0.11 : 0.15;
  slide.addShape(pptx.ShapeType.roundRect, {
    x: x - padX,
    y: y - padY,
    w: screenW + padX * 2,
    h: h + padY * 2,
    rectRadius: 0.2,
    fill: { color: opts.darkBezel === false ? 'FFFFFF' : '0F172A' },
    line: { color: opts.darkBezel === false ? C.line : '334155', width: 1.4 },
    shadow: { type: 'outer', blur: 12, offset: 3, angle: 45, opacity: 0.16, color: '0F172A' },
    objectName: opts.frameObjectName,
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
      x: x - 0.22,
      y: y + h + padY + 0.09,
      w: screenW + 0.44,
      h: 0.36,
      fontFace: FONT,
      fontSize: opts.captionSize ?? 13,
      bold: true,
      color: opts.darkBg ? 'E2E8F0' : C.ink,
      align: 'center',
      margin: 0,
    });
  }
  return screenW;
}

function addPhoneVideo(slide, mp4Path, coverImgPath, x, y, h, opts = {}) {
  const screenW = h * (392 / 852);
  const padX = 0.08;
  const padY = 0.12;
  slide.addShape(pptx.ShapeType.roundRect, {
    x: x - padX,
    y: y - padY,
    w: screenW + padX * 2,
    h: h + padY * 2,
    rectRadius: 0.2,
    fill: { color: '0F172A' },
    line: { color: '334155', width: 1.5 },
    shadow: { type: 'outer', blur: 12, offset: 3, angle: 45, opacity: 0.18, color: '0F172A' },
    objectName: opts.frameObjectName,
  });
  slide.addMedia({
    type: 'video',
    path: mp4Path,
    cover: toBase64Png(coverImgPath),
    x,
    y,
    w: screenW,
    h,
    objectName: opts.videoObjectName,
  });
  if (opts.caption) {
    slide.addText(opts.caption, {
      x: x - 0.2,
      y: y + h + padY + 0.08,
      w: screenW + 0.4,
      h: 0.34,
      fontFace: FONT,
      fontSize: 12,
      bold: true,
      color: C.sapphire,
      align: 'center',
      margin: 0,
    });
  }
}

// =========================================================================
// SLIDE 01 — INTRODUCTION (Deep Royal Sapphire Hero + Large App Showcase)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.deepNavy };

  // Asymmetric warm Sapphire split shape on right
  s.addShape(pptx.ShapeType.rect, {
    x: 8.35,
    y: 0,
    w: 4.983,
    h: 7.5,
    fill: { color: C.sapphire },
    line: { color: C.sapphire, width: 0 },
  });
  s.addShape(pptx.ShapeType.ellipse, {
    x: 8.85,
    y: 1.05,
    w: 4.0,
    h: 4.0,
    fill: { color: C.sapphire, transparency: 100 },
    line: { color: '3B82F6', width: 1.2 },
  });

  // Latest Raahi Lettermark Lockup with tagline "Har Kadam, Aapke Saath."
  s.addImage({
    path: path.join(BRAND, 'raahi_lockup_dark.png'),
    x: 0.78,
    y: 0.65,
    w: 3.85,
    h: 0.9,
    sizing: { type: 'contain', w: 3.85, h: 0.9 },
    objectName: '!!raahi_logo',
  });

  s.addText('Connecting People.\nCreating Opportunities.', {
    x: 0.78,
    y: 2.28,
    w: 7.0,
    h: 1.85,
    fontFace: FONT,
    fontSize: 44,
    bold: true,
    color: 'FFFFFF',
    valign: 'top',
    margin: 0,
    objectName: '!!slide_title',
  });

  s.addShape(pptx.ShapeType.rect, {
    x: 0.78,
    y: 4.35,
    w: 0.95,
    h: 0.05,
    fill: { color: C.amber },
    line: { color: C.amber, width: 0 },
  });

  s.addText(
    'A simple neighbourhood platform where everyday people share home-cooked meals, spare ride seats, and available living spaces.',
    {
      x: 0.78,
      y: 4.65,
      w: 6.8,
      h: 1.15,
      fontFace: FONT,
      fontSize: 20,
      color: 'E2E8F0',
      valign: 'top',
      margin: 0,
    },
  );

  s.addText('Food  ·  Ride  ·  Stay', {
    x: 0.78,
    y: 6.35,
    w: 4.5,
    h: 0.36,
    fontFace: FONT,
    fontSize: 15,
    bold: true,
    charSpacing: 1.4,
    color: '93C5FD',
    margin: 0,
  });

  // Layered live app visuals (Secondary screen softly offset + Hero onboarding)
  addDeviceMockup(s, path.join(SHOTS, 'mob_food_home.png'), 10.45, 1.35, 4.75, {
    thin: true,
  });
  addDeviceMockup(s, path.join(SHOTS, 'mob_onboarding.png'), 8.85, 0.85, 5.45, {
    frameObjectName: '!!hero_phone',
    imgObjectName: '!!hero_screen',
  });

  s.addNotes(
    'Welcome stakeholders. Raahi ("Har Kadam, Aapke Saath.") focuses on connecting neighbours directly for everyday food, rides, and living spaces.',
  );
}

// =========================================================================
// SLIDE 02 — THE PROBLEM (Asymmetric Clean Typography Layout)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.surface };
  addEditorialHeader(s, 'The Problem', 'Three everyday problems to explore.', 2, { titleSize: 34 });

  // Left editorial framing column
  s.addText('Why we started looking closer at local sharing.', {
    x: 0.72,
    y: 2.05,
    w: 4.1,
    h: 1.45,
    fontFace: FONT,
    fontSize: 28,
    bold: true,
    color: C.sapphire,
    margin: 0,
  });
  s.addText(
    'These points represent early problem areas we plan to explore and test with real people.',
    {
      x: 0.72,
      y: 3.7,
      w: 3.95,
      h: 1.25,
      fontFace: FONT,
      fontSize: 18,
      color: C.muted,
      margin: 0,
    },
  );
  s.addShape(pptx.ShapeType.rect, {
    x: 0.72,
    y: 5.55,
    w: 3.6,
    h: 0.04,
    fill: { color: C.line },
    line: { color: C.line, width: 0 },
  });
  s.addText('Problem hypotheses · Pending field validation', {
    x: 0.72,
    y: 5.75,
    w: 3.9,
    h: 0.4,
    fontFace: FONT,
    fontSize: 14,
    bold: true,
    color: C.amberDark,
    margin: 0,
  });

  // Right clean horizontal statement rows (generous whitespace, zero heavy cards)
  const problems = [
    {
      title: 'Finding affordable local options is difficult',
      desc: 'People rely on scattered word-of-mouth and informal groups to find simple meals, rides, or rooms nearby.',
      color: C.sapphire,
    },
    {
      title: 'Limited ways to share what you already have',
      desc: 'Ordinary households with extra food, empty car seats, or a spare room have few simple ways to share them.',
      color: C.ridePurple,
    },
    {
      title: 'Existing apps serve commercial businesses first',
      desc: 'Most large platforms are built for restaurants, fleets, or hotels rather than everyday neighbours.',
      color: C.stayPink,
    },
  ];

  problems.forEach((p, idx) => {
    const py = 2.02 + idx * 1.68;
    s.addShape(pptx.ShapeType.rect, {
      x: 5.35,
      y: py + 0.08,
      w: 0.08,
      h: 1.05,
      fill: { color: p.color },
      line: { color: p.color, width: 0 },
      objectName: `prob_accent_${idx + 1}`,
    });
    s.addText(p.title, {
      x: 5.65,
      y: py,
      w: 6.95,
      h: 0.44,
      fontFace: FONT,
      fontSize: 22,
      bold: true,
      color: C.ink,
      margin: 0,
      objectName: `prob_title_${idx + 1}`,
    });
    s.addText(p.desc, {
      x: 5.65,
      y: py + 0.5,
      w: 6.95,
      h: 0.72,
      fontFace: FONT,
      fontSize: 18,
      color: C.ink2,
      margin: 0,
    });
    if (idx < 2) {
      s.addShape(pptx.ShapeType.rect, {
        x: 5.65,
        y: py + 1.38,
        w: 6.95,
        h: 0.012,
        fill: { color: C.line },
        line: { color: C.line, width: 0 },
      });
    }
  });

  s.addNotes(
    'Emphasize to stakeholders that these three pain points are our starting assumptions to test through interviews, not finished research proof.',
  );
}

// =========================================================================
// SLIDE 03 — WHAT IS RAAHI? (Visual Connection Between Two Groups)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.canvas };
  addEditorialHeader(
    s,
    'What Is Raahi?',
    'Connecting neighbours to share everyday needs.',
    3,
  );

  s.addText(
    'Raahi connects everyday people looking for local help with neighbours ready to share food, rides, and living spaces.',
    {
      x: 1.5,
      y: 1.82,
      w: 10.33,
      h: 0.78,
      fontFace: FONT,
      fontSize: 21,
      color: C.ink2,
      align: 'center',
      margin: 0,
    },
  );

  // Left Side: Local Explorers Visual Node
  s.addImage({
    path: path.join(ASSETS, 'avatars/user-aarav.jpg'),
    x: 1.45,
    y: 2.95,
    w: 1.75,
    h: 1.75,
    sizing: { type: 'cover', w: 1.75, h: 1.75 },
    rounding: true,
    objectName: 'rel_explorer_photo',
  });
  s.addText('Local Explorers', {
    x: 0.85,
    y: 4.88,
    w: 2.95,
    h: 0.42,
    fontFace: FONT,
    fontSize: 22,
    bold: true,
    color: C.sapphire,
    align: 'center',
    margin: 0,
  });
  s.addText('Discover nearby meals, shared rides, and rooms — and reach out directly.', {
    x: 0.8,
    y: 5.36,
    w: 3.05,
    h: 0.85,
    fontFace: FONT,
    fontSize: 16,
    color: C.ink2,
    align: 'center',
    margin: 0,
  });

  // Left Connector Arrow
  s.addShape(pptx.ShapeType.rightArrow, {
    x: 4.18,
    y: 3.7,
    w: 1.15,
    h: 0.28,
    fill: { color: C.cyan },
    line: { color: C.cyan, width: 0 },
    objectName: 'rel_arrow_left',
  });

  // Center Raahi Hub Circle with new R Lettermark
  s.addShape(pptx.ShapeType.ellipse, {
    x: 5.66,
    y: 2.8,
    w: 2.02,
    h: 2.02,
    fill: { color: C.deepNavy },
    line: { color: C.sapphire, width: 3 },
    shadow: { type: 'outer', blur: 14, offset: 3, angle: 45, opacity: 0.18, color: '0F172A' },
    objectName: 'rel_center_hub',
  });
  s.addImage({
    path: path.join(BRAND, 'raahi_mark_white.png'),
    x: 6.27,
    y: 3.18,
    w: 0.8,
    h: 0.92,
    sizing: { type: 'contain', w: 0.8, h: 0.92 },
  });
  s.addText('RAAHI', {
    x: 5.76,
    y: 4.2,
    w: 1.82,
    h: 0.34,
    fontFace: FONT,
    fontSize: 14,
    bold: true,
    charSpacing: 2,
    color: 'FFFFFF',
    align: 'center',
    margin: 0,
  });
  s.addText('Simple discovery, verification, and direct messaging', {
    x: 4.95,
    y: 5.02,
    w: 3.44,
    h: 0.72,
    fontFace: FONT,
    fontSize: 16,
    bold: true,
    color: C.ink,
    align: 'center',
    margin: 0,
  });

  // Right Connector Arrow (pointing both/towards hub cleanly)
  s.addShape(pptx.ShapeType.leftArrow, {
    x: 8.0,
    y: 3.7,
    w: 1.15,
    h: 0.28,
    fill: { color: C.amber },
    line: { color: C.amber, width: 0 },
    objectName: 'rel_arrow_right',
  });

  // Right Side: Service Providers Visual Node
  s.addImage({
    path: path.join(ASSETS, 'providers/provider-meera.jpg'),
    x: 10.15,
    y: 2.95,
    w: 1.75,
    h: 1.75,
    sizing: { type: 'cover', w: 1.75, h: 1.75 },
    rounding: true,
    objectName: 'rel_provider_photo',
  });
  s.addText('Service Providers', {
    x: 9.5,
    y: 4.88,
    w: 3.05,
    h: 0.42,
    fontFace: FONT,
    fontSize: 22,
    bold: true,
    color: C.ink,
    align: 'center',
    margin: 0,
  });
  s.addText('Share extra home food, spare ride seats, or available rooms on your own terms.', {
    x: 9.45,
    y: 5.36,
    w: 3.15,
    h: 0.85,
    fontFace: FONT,
    fontSize: 16,
    color: C.ink2,
    align: 'center',
    margin: 0,
  });

  // Bottom Transparent Open Pricing Callout (user-confirmed framing)
  s.addShape(pptx.ShapeType.roundRect, {
    x: 1.2,
    y: 6.45,
    w: 10.93,
    h: 0.62,
    rectRadius: 0.08,
    fill: { color: C.tintBlue },
    line: { color: 'BFDBFE', width: 1 },
  });
  s.addText(
    'Open Pricing Question: The original vision offers free connections; the prototype tests small unlock & listing fees — final pricing awaits stakeholder confirmation.',
    {
      x: 1.4,
      y: 6.48,
      w: 10.53,
      h: 0.56,
      fontFace: FONT,
      fontSize: 13.5,
      bold: true,
      color: C.sapphire,
      align: 'center',
      valign: 'middle',
      margin: 0,
    },
  );

  s.addNotes(
    'Explain clearly that Raahi creates trusted introductions; the exact pricing approach (free community connections vs. small prototype unlock/listing fees) is intentionally open for validation.',
  );
}

// =========================================================================
// SLIDE 04 — THREE SERVICES, ONE PLATFORM (Large Realistic Photos, Minimal Text)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.surface };
  addEditorialHeader(s, 'Core Services', 'Three services on one platform.', 4, { titleSize: 34 });

  const verticals = [
    {
      name: 'Food',
      desc: 'Share extra homemade meals.',
      photo: path.join(ASSETS, 'food/food-thali.jpg'),
      color: C.sapphire,
    },
    {
      name: 'Ride',
      desc: 'Share available seats while travelling.',
      photo: path.join(ASSETS, 'rides/ride-sedan.jpg'),
      color: C.ridePurple,
    },
    {
      name: 'Stay',
      desc: 'Share spare rooms or living spaces.',
      photo: path.join(ASSETS, 'stays/stay-studio.jpg'),
      color: C.stayPink,
    },
  ];

  verticals.forEach((v, i) => {
    const x = 0.72 + i * 4.06;
    // Tall editorial lifestyle photograph
    s.addImage({
      path: v.photo,
      x,
      y: 1.88,
      w: 3.76,
      h: 3.68,
      sizing: { type: 'cover', w: 3.76, h: 3.68 },
      objectName: `svc_photo_${i + 1}`,
    });
    // Crisp category color accent line beneath photo
    s.addShape(pptx.ShapeType.rect, {
      x,
      y: 5.56,
      w: 3.76,
      h: 0.07,
      fill: { color: v.color },
      line: { color: v.color, width: 0 },
    });
    s.addText(v.name, {
      x,
      y: 5.76,
      w: 3.76,
      h: 0.44,
      fontFace: FONT,
      fontSize: 24,
      bold: true,
      color: C.ink,
      margin: 0,
    });
    s.addText(v.desc, {
      x,
      y: 6.22,
      w: 3.76,
      h: 0.65,
      fontFace: FONT,
      fontSize: 18,
      color: C.ink2,
      margin: 0,
    });
  });

  s.addNotes(
    'Keep this slide visual and effortless: realistic food, ride, and residential photography anchors all three core pillars in 20 words.',
  );
}

// =========================================================================
// SLIDE 05 — WHO IS RAAHI FOR? (High-Contrast Split Composition)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.canvas };
  addEditorialHeader(
    s,
    'Audience',
    'Designed for both sides of the community.',
    5,
  );

  // Left Light Editorial Block: Local Explorers
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.72,
    y: 1.86,
    w: 5.75,
    h: 5.05,
    rectRadius: 0.12,
    fill: { color: C.surface },
    line: { color: C.line, width: 1 },
    objectName: 'aud_explorers_panel',
  });
  s.addImage({
    path: path.join(ASSETS, 'avatars/user-aarav.jpg'),
    x: 1.12,
    y: 2.25,
    w: 1.35,
    h: 1.35,
    sizing: { type: 'cover', w: 1.35, h: 1.35 },
    rounding: true,
  });
  s.addText('Local Explorers', {
    x: 1.12,
    y: 3.85,
    w: 4.9,
    h: 0.54,
    fontFace: FONT,
    fontSize: 30,
    bold: true,
    color: C.sapphire,
    margin: 0,
  });
  s.addText(
    'Students, travellers, working professionals, and local residents.',
    {
      x: 1.12,
      y: 4.5,
      w: 4.9,
      h: 1.05,
      fontFace: FONT,
      fontSize: 21,
      color: C.ink,
      margin: 0,
    },
  );
  s.addText('Looking for trustworthy, budget-friendly help right in their neighbourhood.', {
    x: 1.12,
    y: 5.7,
    w: 4.9,
    h: 0.85,
    fontFace: FONT,
    fontSize: 17,
    color: C.muted,
    margin: 0,
  });

  // Right Deep Sapphire Block: Service Providers
  s.addShape(pptx.ShapeType.roundRect, {
    x: 6.86,
    y: 1.86,
    w: 5.75,
    h: 5.05,
    rectRadius: 0.12,
    fill: { color: C.deepNavy },
    line: { color: C.deepNavy, width: 0 },
    objectName: 'aud_providers_panel',
  });
  s.addImage({
    path: path.join(ASSETS, 'providers/provider-meera.jpg'),
    x: 7.26,
    y: 2.25,
    w: 1.25,
    h: 1.25,
    sizing: { type: 'cover', w: 1.25, h: 1.25 },
    rounding: true,
  });
  s.addImage({
    path: path.join(ASSETS, 'providers/provider-rohan.jpg'),
    x: 8.68,
    y: 2.25,
    w: 1.25,
    h: 1.25,
    sizing: { type: 'cover', w: 1.25, h: 1.25 },
    rounding: true,
  });
  s.addImage({
    path: path.join(ASSETS, 'providers/provider-sunita.jpg'),
    x: 10.1,
    y: 2.25,
    w: 1.25,
    h: 1.25,
    sizing: { type: 'cover', w: 1.25, h: 1.25 },
    rounding: true,
  });
  s.addText('Service Providers', {
    x: 7.26,
    y: 3.85,
    w: 4.95,
    h: 0.54,
    fontFace: FONT,
    fontSize: 30,
    bold: true,
    color: 'FFFFFF',
    margin: 0,
  });
  s.addText(
    'Home cooks, private vehicle owners, and people with available living spaces.',
    {
      x: 7.26,
      y: 4.5,
      w: 4.95,
      h: 1.05,
      fontFace: FONT,
      fontSize: 21,
      color: 'E2E8F0',
      margin: 0,
    },
  );
  s.addText('Anyone with spare time, meals, seats, or rooms who wants a simple way to share.', {
    x: 7.26,
    y: 5.7,
    w: 4.95,
    h: 0.85,
    fontFace: FONT,
    fontSize: 17,
    color: '93C5FD',
    margin: 0,
  });
}

// =========================================================================
// SLIDE 06 — OUR RESEARCH PROCESS (7-Step Visual Sequence + Research Board)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.surface };
  addEditorialHeader(
    s,
    'Design & Research Process',
    'A structured path from idea to interface.',
    6,
  );

  // Horizontal 7-step connected visual bar
  const processSteps = [
    'Product\nDiscovery',
    'Competitor\nAnalysis',
    'Proto-\nPersonas',
    'User\nJourney',
    'Information\nArchitecture',
    'User\nFlows',
    'UI\nDesign',
  ];

  s.addShape(pptx.ShapeType.rect, {
    x: 1.2,
    y: 2.28,
    w: 10.9,
    h: 0.04,
    fill: { color: C.line },
    line: { color: C.line, width: 0 },
  });

  processSteps.forEach((lbl, idx) => {
    const sx = 0.72 + idx * 1.72;
    const isLast = idx === 6;
    s.addShape(pptx.ShapeType.roundRect, {
      x: sx,
      y: 1.88,
      w: 1.56,
      h: 0.82,
      rectRadius: 0.1,
      fill: { color: isLast ? C.sapphire : C.tintBlue },
      line: { color: isLast ? C.sapphire : 'BFDBFE', width: 1 },
      objectName: `proc_step_${idx + 1}`,
    });
    s.addText(lbl, {
      x: sx + 0.06,
      y: 1.9,
      w: 1.44,
      h: 0.78,
      fontFace: FONT,
      fontSize: 13.5,
      bold: true,
      color: isLast ? 'FFFFFF' : C.sapphire,
      align: 'center',
      valign: 'middle',
      margin: 0,
    });
  });

  // Actual Research Board visual capture (left 62%) + concise human explanation (right 35%)
  s.addImage({
    path: path.join(BRAND, 'research_board_preview.png'),
    x: 0.72,
    y: 3.05,
    w: 7.75,
    h: 4.05,
    sizing: { type: 'contain', w: 7.75, h: 4.05 },
    objectName: 'research_board_img',
  });

  s.addText('Grounded in structured planning.', {
    x: 8.85,
    y: 3.25,
    w: 3.75,
    h: 0.78,
    fontFace: FONT,
    fontSize: 23,
    bold: true,
    color: C.ink,
    margin: 0,
  });
  s.addText(
    'Every screen traces back to our product research board — keeping assumptions clearly separated from confirmed facts as we prepare for real user interviews.',
    {
      x: 8.85,
      y: 4.18,
      w: 3.75,
      h: 2.3,
      fontFace: FONT,
      fontSize: 18,
      color: C.ink2,
      margin: 0,
    },
  );
}

// =========================================================================
// SLIDE 07 — COMPETITOR ANALYSIS (Original 5 Competitors + Logos + Simple Table)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.canvas };
  addEditorialHeader(
    s,
    'Competitor Landscape',
    'Learning from five existing platforms.',
    7,
  );

  // Header row for custom visual table (allows embedding actual competitor logos cleanly in column 1!)
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.72,
    y: 1.76,
    w: 11.89,
    h: 0.48,
    rectRadius: 0.06,
    fill: { color: C.deepNavy },
    line: { color: C.deepNavy, width: 0 },
  });
  [
    ['Platform', 0.92, 2.35],
    ['Primary Focus', 3.45, 2.35],
    ['What Raahi Learns', 6.0, 3.15],
    ['How Raahi Offers a Different Approach', 9.35, 3.1],
  ].forEach(([txt, hx, hw]) => {
    s.addText(txt, {
      x: hx,
      y: 1.76,
      w: hw,
      h: 0.48,
      fontFace: FONT,
      fontSize: 13.5,
      bold: true,
      color: 'FFFFFF',
      valign: 'middle',
      margin: 0,
    });
  });

  const comps = [
    {
      logo: 'comp_zomato.png',
      focus: 'Restaurant food & fast delivery',
      learn: 'Fast food filtering, clear photos & dietary labels',
      differs: 'Connects neighbours for affordable homemade meals instead of restaurants',
    },
    {
      logo: 'comp_homefoodi.png',
      focus: 'Home-chef food marketplace',
      learn: 'Celebrating home cooks with clear kitchen trust signals',
      differs: 'Brings food together with everyday rides and living spaces in one app',
    },
    {
      logo: 'comp_blablacar.png',
      focus: 'Shared intercity car travel',
      learn: 'Showing route stops, seats & luggage clarity upfront',
      differs: 'Pairs daily commuting needs with neighbourhood meals and rooms',
    },
    {
      logo: 'comp_airbnb.png',
      focus: 'Stays & hosted rentals',
      learn: 'Clear house rules, amenities & host expectations',
      differs: 'Designed around simple local & student rooms with direct contact',
    },
    {
      logo: 'comp_makemytrip.png',
      focus: 'Commercial flights & hotels',
      learn: 'Smooth date, location & price comparison tools',
      differs: 'Built for personal neighbour-to-neighbour sharing, not travel agencies',
    },
  ];

  comps.forEach((c, idx) => {
    const ry = 2.36 + idx * 0.94;
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.72,
      y: ry,
      w: 11.89,
      h: 0.84,
      rectRadius: 0.08,
      fill: { color: C.surface },
      line: { color: C.line, width: 0.85 },
      objectName: `comp_row_${idx + 1}`,
    });
    s.addImage({
      path: path.join(BRAND, c.logo),
      x: 0.9,
      y: ry + 0.16,
      w: 1.75,
      h: 0.52,
      sizing: { type: 'contain', w: 1.75, h: 0.52 },
    });
    s.addText(c.focus, {
      x: 3.45,
      y: ry + 0.1,
      w: 2.35,
      h: 0.64,
      fontFace: FONT,
      fontSize: 13.5,
      bold: true,
      color: C.ink,
      valign: 'middle',
      margin: 0,
    });
    s.addText(c.learn, {
      x: 6.0,
      y: ry + 0.1,
      w: 3.15,
      h: 0.64,
      fontFace: FONT,
      fontSize: 13.5,
      color: C.ink2,
      valign: 'middle',
      margin: 0,
    });
    s.addText(c.differs, {
      x: 9.35,
      y: ry + 0.1,
      w: 3.1,
      h: 0.64,
      fontFace: FONT,
      fontSize: 13.5,
      color: C.sapphire,
      bold: true,
      valign: 'middle',
      margin: 0,
    });
  });

  s.addNotes(
    'Original 5 competitors preserved from early product discovery: Zomato, Homefoodi, BlaBlaCar, Airbnb, and MakeMyTrip. No invented competitor fees or adoption statistics.',
  );
}

// =========================================================================
// SLIDE 08 — UNDERSTANDING OUR USERS (Clean Assumption-Based Proto-Personas)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.surface };
  addEditorialHeader(
    s,
    'Proto-Personas · Assumption-Based',
    'Understanding user needs before interviews.',
    8,
  );

  s.addText('Working assumptions created to guide user interviews — no participant interviews conducted yet.', {
    x: 0.72,
    y: 1.66,
    w: 11.89,
    h: 0.34,
    fontFace: FONT,
    fontSize: 15,
    bold: true,
    color: C.amberDark,
    margin: 0,
  });

  const personas = [
    {
      role: 'Food · Home Cook & Meal Seeker',
      photo: path.join(ASSETS, 'providers/provider-meera.jpg'),
      color: C.sapphire,
      needs: 'Fresh, hygienic homemade meals nearby at fair everyday cost.',
      motivation: 'Save daily cooking effort while cooks share extra portions safely.',
      challenge: 'Unclear ingredients, freshness timing, or sold-out items.',
    },
    {
      role: 'Ride · Car Owner & Daily Traveller',
      photo: path.join(ASSETS, 'providers/provider-rohan.jpg'),
      color: C.ridePurple,
      needs: 'Timely seats on regular city or highway routes with luggage room.',
      motivation: 'Offset fuel expenses while helping fellow travellers commute.',
      challenge: 'Unclear pickup spots or anxiety around sharing phone numbers early.',
    },
    {
      role: 'Stay · Residential Host & Newcomer',
      photo: path.join(ASSETS, 'providers/provider-sunita.jpg'),
      color: C.stayPink,
      needs: 'Clear monthly rent, security deposit, and house rules before visiting.',
      motivation: 'Find respectful long-term roommates or tenants in spare space.',
      challenge: 'Brokerage costs, hidden rules, or unverified room photos.',
    },
  ];

  personas.forEach((p, idx) => {
    const px = 0.72 + idx * 4.06;
    s.addShape(pptx.ShapeType.roundRect, {
      x: px,
      y: 2.15,
      w: 3.76,
      h: 4.92,
      rectRadius: 0.12,
      fill: { color: C.canvas },
      line: { color: C.line, width: 1 },
      objectName: `persona_col_${idx + 1}`,
    });
    s.addImage({
      path: p.photo,
      x: px + 1.28,
      y: 2.42,
      w: 1.2,
      h: 1.2,
      sizing: { type: 'cover', w: 1.2, h: 1.2 },
      rounding: true,
    });
    s.addText(p.role, {
      x: px + 0.2,
      y: 3.76,
      w: 3.36,
      h: 0.44,
      fontFace: FONT,
      fontSize: 16.5,
      bold: true,
      color: p.color,
      align: 'center',
      margin: 0,
    });

    [
      ['MAIN NEED', p.needs],
      ['MOTIVATION', p.motivation],
      ['KEY CHALLENGE', p.challenge],
    ].forEach(([lbl, body], bi) => {
      const by = 4.34 + bi * 0.88;
      s.addText(lbl, {
        x: px + 0.24,
        y: by,
        w: 3.28,
        h: 0.22,
        fontFace: FONT,
        fontSize: 10.5,
        bold: true,
        color: C.muted,
        margin: 0,
      });
      s.addText(body, {
        x: px + 0.24,
        y: by + 0.22,
        w: 3.28,
        h: 0.54,
        fontFace: FONT,
        fontSize: 13.5,
        color: C.ink,
        margin: 0,
      });
    });
  });
}

// =========================================================================
// SLIDE 09 — INFORMATION ARCHITECTURE (Human-Readable Screen Tree)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.canvas };
  addEditorialHeader(
    s,
    'Information Architecture',
    'One simple structure for every user.',
    9,
  );

  // Root Raahi Platform Hub
  s.addShape(pptx.ShapeType.roundRect, {
    x: 4.95,
    y: 1.8,
    w: 3.43,
    h: 0.62,
    rectRadius: 0.1,
    fill: { color: C.deepNavy },
    line: { color: C.deepNavy, width: 0 },
    objectName: 'ia_root',
  });
  s.addText('Raahi Platform', {
    x: 4.95,
    y: 1.8,
    w: 3.43,
    h: 0.62,
    fontFace: FONT,
    fontSize: 18,
    bold: true,
    color: 'FFFFFF',
    align: 'center',
    valign: 'middle',
    margin: 0,
  });

  // Clean horizontal tree bus (4 clear human-readable branches)
  s.addShape(pptx.ShapeType.rect, {
    x: 6.66,
    y: 2.42,
    w: 0.02,
    h: 0.34,
    fill: { color: '94A3B8' },
    line: { color: '94A3B8', width: 0 },
  });
  s.addShape(pptx.ShapeType.rect, {
    x: 2.15,
    y: 2.76,
    w: 9.02,
    h: 0.02,
    fill: { color: '94A3B8' },
    line: { color: '94A3B8', width: 0 },
  });

  const treeCols = [
    {
      title: 'Welcome & Entry',
      color: C.cyanDark,
      tint: C.cyanTint,
      items: ['Choose Language', 'Select User Role', 'Detect Location', 'Sign In (When Needed)', 'Help Guide'],
    },
    {
      title: 'Customer App',
      color: C.sapphire,
      tint: C.tintBlue,
      items: ['Browse Food, Ride & Stay', 'Search & Smart Filters', 'Listing Details & Reviews', 'Raahi AI Assistant', 'Messages, Saved & Wallet'],
    },
    {
      title: 'Service Provider',
      color: C.ridePurple,
      tint: C.rideTint,
      items: ['Provider Dashboard', 'Add New Service', 'Identity & Documents', 'Manage Active Listings', 'Messages & Customer Reviews'],
    },
    {
      title: 'Admin Management',
      color: C.emerald,
      tint: C.emeraldTint,
      items: ['Platform Overview', 'Users & Service Providers', 'Document Verification', 'Service Moderation', 'Support & Safety Reports'],
    },
  ];

  treeCols.forEach((col, i) => {
    const cx = 0.72 + i * 3.06;
    const mid = cx + 1.38;
    s.addShape(pptx.ShapeType.rect, {
      x: mid,
      y: 2.76,
      w: 0.02,
      h: 0.28,
      fill: { color: '94A3B8' },
      line: { color: '94A3B8', width: 0 },
    });
    s.addShape(pptx.ShapeType.roundRect, {
      x: cx,
      y: 3.04,
      w: 2.76,
      h: 0.54,
      rectRadius: 0.08,
      fill: { color: col.color },
      line: { color: col.color, width: 0 },
      objectName: `ia_col_${i + 1}`,
    });
    s.addText(col.title, {
      x: cx,
      y: 3.04,
      w: 2.76,
      h: 0.54,
      fontFace: FONT,
      fontSize: 15,
      bold: true,
      color: 'FFFFFF',
      align: 'center',
      valign: 'middle',
      margin: 0,
    });

    col.items.forEach((label, li) => {
      const ly = 3.74 + li * 0.65;
      s.addShape(pptx.ShapeType.roundRect, {
        x: cx,
        y: ly,
        w: 2.76,
        h: 0.52,
        rectRadius: 0.07,
        fill: { color: C.surface },
        line: { color: C.line, width: 1 },
        objectName: `ia_node_${i + 1}_${li + 1}`,
      });
      s.addText(label, {
        x: cx + 0.1,
        y: ly,
        w: 2.56,
        h: 0.52,
        fontFace: FONT,
        fontSize: 13.5,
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
// SLIDE 10 — CUSTOMER EXPERIENCE (Flow + Guest Browsing Screenshots + Silent MP4)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.surface };
  addEditorialHeader(
    s,
    'Customer Experience',
    'Explore freely before you sign in.',
    10,
    { titleSize: 34 },
  );

  // Horizontal 6-Step Customer Journey Ribbon
  const cFlow = [
    'Select Role',
    'Explore Services',
    'Browse Listings',
    'Login When Required',
    'View Details',
    'Connect',
  ];
  cFlow.forEach((step, idx) => {
    const sx = 0.72 + idx * 2.02;
    const isHighlight = idx === 3 || idx === 5;
    s.addShape(pptx.ShapeType.roundRect, {
      x: sx,
      y: 1.78,
      w: 1.76,
      h: 0.54,
      rectRadius: 0.08,
      fill: { color: isHighlight ? C.sapphire : C.tintBlue },
      line: { color: isHighlight ? C.sapphire : 'BFDBFE', width: 1 },
      objectName: `cust_flow_${idx + 1}`,
    });
    s.addText(step, {
      x: sx + 0.04,
      y: 1.78,
      w: 1.68,
      h: 0.54,
      fontFace: FONT,
      fontSize: 11.5,
      bold: true,
      color: isHighlight ? 'FFFFFF' : C.sapphire,
      align: 'center',
      valign: 'middle',
      margin: 0,
    });
    if (idx < 5) {
      s.addShape(pptx.ShapeType.rightArrow, {
        x: sx + 1.81,
        y: 1.98,
        w: 0.16,
        h: 0.14,
        fill: { color: '94A3B8' },
        line: { color: '94A3B8', width: 0 },
      });
    }
  });

  // Left highlight message + 3 large real screenshots (Role -> Explore -> Locked Detail before Login)
  addDeviceMockup(s, path.join(SHOTS, 'mob_role.png'), 0.85, 2.66, 3.68, {
    caption: '1. Select Role',
    thin: true,
  });
  addDeviceMockup(s, path.join(SHOTS, 'mob_food_home.png'), 3.12, 2.66, 3.68, {
    caption: '2. Browse Without Login',
    thin: true,
  });
  addDeviceMockup(s, path.join(SHOTS, 'mob_listing_locked.png'), 5.39, 2.66, 3.68, {
    caption: '3. Sign In Only to Connect',
    thin: true,
  });

  // Right silent video walkthrough + key insight caption
  addPhoneVideo(
    s,
    path.join(VIDS, 'customer_unlock_journey.mp4'),
    path.join(SHOTS, 'mob_listing_unlocked.png'),
    8.15,
    2.66,
    3.68,
    {
      frameObjectName: '!!video_phone',
      videoObjectName: 'cust_demo_mp4',
      caption: 'Silent App Walkthrough',
    },
  );

  s.addShape(pptx.ShapeType.roundRect, {
    x: 10.22,
    y: 2.72,
    w: 2.38,
    h: 3.9,
    rectRadius: 0.1,
    fill: { color: C.canvas },
    line: { color: C.line, width: 1 },
  });
  s.addText('Zero Early Login Barrier', {
    x: 10.4,
    y: 3.0,
    w: 2.02,
    h: 0.72,
    fontFace: FONT,
    fontSize: 18,
    bold: true,
    color: C.sapphire,
    margin: 0,
  });
  s.addText(
    'People can browse local meals, rides, and rooms freely. Private addresses stay hidden until they sign in and view full details.',
    {
      x: 10.4,
      y: 3.82,
      w: 2.02,
      h: 2.4,
      fontFace: FONT,
      fontSize: 14.5,
      color: C.ink2,
      margin: 0,
    },
  );
}

// =========================================================================
// SLIDE 11 — SERVICE PROVIDER EXPERIENCE (Flow + Real Captures + Prototype Clarity)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.canvas };
  addEditorialHeader(
    s,
    'Service Provider Experience',
    'Simple steps to list services and earn.',
    11,
  );

  const pFlow = [
    'Choose Service',
    'Add Details',
    'Complete Verification',
    'Publish',
    'Manage Requests',
  ];
  pFlow.forEach((step, idx) => {
    const sx = 0.72 + idx * 2.42;
    const isVerif = idx === 2;
    s.addShape(pptx.ShapeType.roundRect, {
      x: sx,
      y: 1.78,
      w: 2.14,
      h: 0.54,
      rectRadius: 0.08,
      fill: { color: isVerif ? C.amberTint : C.tintBlue },
      line: { color: isVerif ? C.amber : 'BFDBFE', width: 1 },
      objectName: `prov_flow_${idx + 1}`,
    });
    s.addText(step, {
      x: sx + 0.06,
      y: 1.78,
      w: 2.02,
      h: 0.54,
      fontFace: FONT,
      fontSize: 12.5,
      bold: true,
      color: isVerif ? C.amberDark : C.sapphire,
      align: 'center',
      valign: 'middle',
      margin: 0,
    });
    if (idx < 4) {
      s.addShape(pptx.ShapeType.rightArrow, {
        x: sx + 2.19,
        y: 1.98,
        w: 0.18,
        h: 0.14,
        fill: { color: '94A3B8' },
        line: { color: '94A3B8', width: 0 },
      });
    }
  });

  // Left: Silent MP4 Video of AI Service Addition
  addPhoneVideo(
    s,
    path.join(VIDS, 'provider_ai_listing.mp4'),
    path.join(SHOTS, 'mob_provider_wizard.png'),
    0.88,
    2.64,
    3.62,
    {
      frameObjectName: '!!video_phone',
      videoObjectName: 'prov_demo_mp4',
      caption: 'Silent AI Setup Demo',
    },
  );

  // Center/Right 3 real Provider Screenshots
  addDeviceMockup(s, path.join(SHOTS, 'mob_provider_categories.png'), 3.45, 2.66, 3.62, {
    caption: 'Choose Category',
    thin: true,
  });
  addDeviceMockup(s, path.join(SHOTS, 'mob_provider_verify.png'), 5.75, 2.66, 3.62, {
    caption: 'Verification Check',
    thin: true,
  });
  addDeviceMockup(s, path.join(SHOTS, 'mob_provider_dash.png'), 8.05, 2.66, 3.62, {
    caption: 'Manage Services',
    thin: true,
  });

  // Right Clarity Column separating intended verification flow from prototype shortcut
  s.addShape(pptx.ShapeType.roundRect, {
    x: 10.22,
    y: 2.66,
    w: 2.38,
    h: 4.12,
    rectRadius: 0.1,
    fill: { color: C.amberTint },
    line: { color: 'FDE68A', width: 1 },
  });
  s.addText('Intended vs. Current Prototype', {
    x: 10.4,
    y: 2.9,
    w: 2.02,
    h: 0.65,
    fontFace: FONT,
    fontSize: 16.5,
    bold: true,
    color: C.amberDark,
    margin: 0,
  });
  s.addText(
    'Intended: Approval happens before listings appear publicly.\n\nPrototype today: Providers can still finish checkout while verification is pending — this rule will be locked before launch.',
    {
      x: 10.4,
      y: 3.66,
      w: 2.02,
      h: 2.85,
      fontFace: FONT,
      fontSize: 13.5,
      color: '78350F',
      margin: 0,
    },
  );
}

// =========================================================================
// SLIDE 12 — APPLICATION SHOWCASE (5 Large Device Mockups: Food, Ride, Stay, Customer, AI)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.deepNavy };
  addEditorialHeader(
    s,
    'Application Showcase',
    'Built for everyday clarity and ease.',
    12,
    { dark: true, titleSize: 34 },
  );

  const showcaseScreens = [
    { file: 'mob_food_home.png', label: 'Customer Home · Food' },
    { file: 'mob_ride_home.png', label: 'Shared Rides' },
    { file: 'mob_stay_home.png', label: 'Local Stays' },
    { file: 'mob_listing_unlocked.png', label: 'Service Details' },
    { file: 'mob_ai_assistant.png', label: 'Raahi AI Assistant' },
  ];

  showcaseScreens.forEach((item, i) => {
    const px = 0.85 + i * 2.42;
    addDeviceMockup(s, path.join(SHOTS, item.file), px, 2.02, 4.2, {
      frameObjectName: `showcase_phone_${i + 1}`,
      caption: item.label,
      captionSize: 13.5,
      darkBg: true,
      thin: true,
    });
  });

  s.addNotes(
    'Highlights live Food, Ride, Stay discovery, unlocked customer connection view, and the bilingual Raahi AI voice & chat assistant.',
  );
}

// =========================================================================
// SLIDE 13 — ADMIN MANAGEMENT (Latest Dashboard + Essential Plain-English Summary)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.surface };
  addEditorialHeader(
    s,
    'Admin Portal',
    'Managing trust, listings, and support.',
    13,
    { titleSize: 34 },
  );

  // Large clean desktop browser frame with live silent Admin walkthrough + Dashboard screenshot cover
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.72,
    y: 1.85,
    w: 7.75,
    h: 5.05,
    rectRadius: 0.1,
    fill: { color: C.ink },
    line: { color: '334155', width: 1.4 },
    shadow: { type: 'outer', blur: 14, offset: 4, angle: 45, opacity: 0.18, color: '0F172A' },
  });
  ['EF4444', 'F59E0B', '22C55E'].forEach((dc, di) => {
    s.addShape(pptx.ShapeType.ellipse, {
      x: 0.94 + di * 0.2,
      y: 1.98,
      w: 0.11,
      h: 0.11,
      fill: { color: dc },
      line: { color: dc, width: 0 },
    });
  });
  s.addText('Raahi Management System', {
    x: 1.65,
    y: 1.93,
    w: 5.0,
    h: 0.22,
    fontFace: FONT,
    fontSize: 10.5,
    color: '94A3B8',
    margin: 0,
  });
  s.addMedia({
    type: 'video',
    path: path.join(VIDS, 'admin_portal_ops.mp4'),
    cover: toBase64Png(path.join(SHOTS, 'adm_dashboard.png')),
    x: 0.84,
    y: 2.22,
    w: 7.51,
    h: 4.55,
    objectName: 'admin_portal_mp4',
  });

  // Right clean plain-English summary (~38 words)
  s.addText('Everything our team needs in one calm workspace.', {
    x: 8.88,
    y: 2.02,
    w: 3.72,
    h: 0.95,
    fontFace: FONT,
    fontSize: 22,
    bold: true,
    color: C.sapphire,
    margin: 0,
  });

  const adminBullets = [
    'Review customer and provider accounts',
    'Approve or moderate service listings',
    'Check uploaded identity documents',
    'Handle transactions and refund requests',
    'Respond to customer support tickets',
  ];

  s.addText(
    adminBullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })),
    {
      x: 8.88,
      y: 3.22,
      w: 3.72,
      h: 3.1,
      fontFace: FONT,
      fontSize: 17.5,
      color: C.ink,
      paraSpaceAfter: 12,
      margin: 0,
    },
  );

  s.addNotes(
    'Note: Sample dashboard figures inside the video/screenshot are demonstration data only and do not represent live market usage.',
  );
}

// =========================================================================
// SLIDE 14 — TRUST & SAFETY (Implemented vs. Planned Improvements)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.canvas };
  addEditorialHeader(
    s,
    'Trust & Safety',
    'Protecting privacy and safety by design.',
    14,
  );

  // Left: Implemented Today (clean surface + real KYC screenshot strip)
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.72,
    y: 1.85,
    w: 5.75,
    h: 3.15,
    rectRadius: 0.1,
    fill: { color: C.surface },
    line: { color: C.line, width: 1 },
  });
  s.addText('Available in the Prototype Today', {
    x: 1.0,
    y: 2.08,
    w: 5.2,
    h: 0.42,
    fontFace: FONT,
    fontSize: 20,
    bold: true,
    color: C.emerald,
    margin: 0,
  });
  s.addText(
    [
      { text: 'Private phone numbers & exact addresses stay hidden before login', options: { bullet: true, breakLine: true } },
      { text: 'Category-specific document checklists inside Admin Verification', options: { bullet: true, breakLine: true } },
      { text: 'Honest customer ratings, provider replies & review moderation', options: { bullet: true, breakLine: true } },
      { text: 'Built-in safety reporting and customer support desk', options: { bullet: true } },
    ],
    {
      x: 1.0,
      y: 2.62,
      w: 5.2,
      h: 2.2,
      fontFace: FONT,
      fontSize: 15.5,
      color: C.ink,
      paraSpaceAfter: 8,
      margin: 0,
    },
  );

  // Right: Planned Improvements before Public Launch
  s.addShape(pptx.ShapeType.roundRect, {
    x: 6.86,
    y: 1.85,
    w: 5.75,
    h: 3.15,
    rectRadius: 0.1,
    fill: { color: C.amberTint },
    line: { color: 'FDE68A', width: 1 },
  });
  s.addText('Planned Before Public Launch', {
    x: 7.14,
    y: 2.08,
    w: 5.2,
    h: 0.42,
    fontFace: FONT,
    fontSize: 20,
    bold: true,
    color: C.amberDark,
    margin: 0,
  });
  s.addText(
    [
      { text: 'Live government verification checks (Aadhaar, DigiLocker, FSSAI, DL)', options: { bullet: true, breakLine: true } },
      { text: 'Require verification approval automatically before listings go live', options: { bullet: true, breakLine: true } },
      { text: 'Real payment gateway integration with automated refund processing', options: { bullet: true, breakLine: true } },
      { text: 'Encrypted server-side document storage and consent controls', options: { bullet: true } },
    ],
    {
      x: 7.14,
      y: 2.62,
      w: 5.2,
      h: 2.2,
      fontFace: FONT,
      fontSize: 15.5,
      color: '78350F',
      paraSpaceAfter: 8,
      margin: 0,
    },
  );

  // Bottom Real Visual Proof Strip (uncropped 16:10 Admin KYC & Support frames centered inside columns)
  s.addShape(pptx.ShapeType.roundRect, {
    x: 0.72,
    y: 5.14,
    w: 5.75,
    h: 2.04,
    rectRadius: 0.08,
    fill: { color: C.surface },
    line: { color: C.line, width: 1 },
  });
  s.addImage({
    path: path.join(SHOTS, 'adm_verifications.png'),
    x: 2.03,
    y: 5.2,
    w: 3.12,
    h: 1.92,
    sizing: { type: 'contain', w: 3.12, h: 1.92 },
  });

  s.addShape(pptx.ShapeType.roundRect, {
    x: 6.86,
    y: 5.14,
    w: 5.75,
    h: 2.04,
    rectRadius: 0.08,
    fill: { color: C.surface },
    line: { color: C.line, width: 1 },
  });
  s.addImage({
    path: path.join(SHOTS, 'adm_support.png'),
    x: 8.17,
    y: 5.2,
    w: 3.12,
    h: 1.92,
    sizing: { type: 'contain', w: 3.12, h: 1.92 },
  });
}

// =========================================================================
// SLIDE 15 — WHAT'S NEXT? & CLOSING (Roadmap + Confirmed Brand Lockup)
// =========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.deepNavy };
  addEditorialHeader(
    s,
    "What's Next?",
    'The road from validation to pilot launch.',
    15,
    { dark: true },
  );

  // Clean horizontal 5-milestone progression line
  s.addShape(pptx.ShapeType.rect, {
    x: 1.4,
    y: 2.38,
    w: 10.5,
    h: 0.04,
    fill: { color: '3B82F6' },
    line: { color: '3B82F6', width: 0 },
  });

  const roadmap = [
    ['Research\nValidation', 'Conduct real interviews & confirm pricing model', C.cyan],
    ['Design\nRefinement', 'Simplify unclear copy based on user feedback', '60A5FA'],
    ['Usability\nTesting', 'Test English, Hindi & assistive journeys', 'A78BFA'],
    ['Core\nDevelopment', 'Build secure payments, server auth & KYC', C.amber],
    ['Pilot\nLaunch', 'Start small in one local city & measure replies', '34D399'],
  ];

  roadmap.forEach(([title, sub, dotCol], idx) => {
    const rx = 0.72 + idx * 2.42;
    s.addShape(pptx.ShapeType.ellipse, {
      x: rx + 0.94,
      y: 2.22,
      w: 0.34,
      h: 0.34,
      fill: { color: dotCol },
      line: { color: C.deepNavy, width: 2.5 },
      objectName: `next_dot_${idx + 1}`,
    });
    s.addText(title, {
      x: rx + 0.04,
      y: 2.74,
      w: 2.14,
      h: 0.66,
      fontFace: FONT,
      fontSize: 18,
      bold: true,
      color: 'FFFFFF',
      align: 'center',
      margin: 0,
    });
    s.addText(sub, {
      x: rx + 0.04,
      y: 3.48,
      w: 2.14,
      h: 0.85,
      fontFace: FONT,
      fontSize: 13.5,
      color: 'CBD5E1',
      align: 'center',
      margin: 0,
    });
  });

  // Clean Closing Centerpiece with latest Raahi lettermark + "Har Kadam, Aapke Saath."
  s.addShape(pptx.ShapeType.rect, {
    x: 0.72,
    y: 4.82,
    w: 11.89,
    h: 0.015,
    fill: { color: '1E3A8A' },
    line: { color: '1E3A8A', width: 0 },
  });
  s.addImage({
    path: path.join(BRAND, 'raahi_lockup_dark.png'),
    x: 0.72,
    y: 5.3,
    w: 4.6,
    h: 1.15,
    sizing: { type: 'contain', w: 4.6, h: 1.15 },
    objectName: '!!raahi_logo_close',
  });
  s.addText('Thank you.', {
    x: 6.2,
    y: 5.45,
    w: 6.4,
    h: 0.75,
    fontFace: FONT,
    fontSize: 36,
    bold: true,
    color: 'FFFFFF',
    align: 'right',
    valign: 'middle',
    margin: 0,
  });

  s.addNotes(
    'Closing slide summarizes the immediate next milestones (Research Validation -> Pilot Launch) and confirms brand identity with the geometric R lettermark and Har Kadam, Aapke Saath.',
  );
}

await pptx.writeFile({ fileName: OUT_PPTX });
console.log('GENERATED_V2_PPTX=' + OUT_PPTX);
