import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire('e:/Rahi App/package.json');
const { chromium } = require('playwright');

const BASE = 'http://localhost:5173';
const BRAND_DIR = 'e:/Rahi App/presentation/_brand_v2';
const SHOTS_DIR = 'e:/Rahi App/presentation/screenshots';

fs.mkdirSync(BRAND_DIR, { recursive: true });
fs.mkdirSync(SHOTS_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rawSvg = fs.readFileSync('e:/Rahi App/logo/raahi-lettermark-vector.svg', 'utf8');
const whiteSvg = rawSvg.replace('#233688', '#FFFFFF');

const browser = await chromium.launch();

// 1. Render crisp 4x transparent lettermarks from logo/raahi-lettermark-vector.svg
for (const [name, svg] of [
  ['raahi_mark_blue.png', rawSvg],
  ['raahi_mark_white.png', whiteSvg],
]) {
  const p = await browser.newPage({ viewport: { width: 420, height: 480 }, deviceScaleFactor: 2 });
  await p.setContent(
    `<html><body style="margin:0;background:transparent;display:flex;align-items:center;justify-content:center;width:420px;height:480px">${svg.replace(
      '<svg ',
      '<svg style="width:380px;height:434px;display:block" ',
    )}</body></html>`,
  );
  await p.screenshot({ path: path.join(BRAND_DIR, name), omitBackground: true });
  await p.close();
}

// 2. Render full lockups (Lettermark + "Raahi" + "Har Kadam, Aapke Saath.") matching BrandLogo.tsx
for (const [name, markSvg, ink, sub] of [
  ['raahi_lockup_light.png', rawSvg, '#233688', 'rgba(35,54,136,0.82)'],
  ['raahi_lockup_dark.png', whiteSvg, '#FFFFFF', 'rgba(255,255,255,0.88)'],
]) {
  const p = await browser.newPage({ viewport: { width: 640, height: 150 }, deviceScaleFactor: 2 });
  await p.setContent(`
    <html><body style="margin:0;background:transparent;display:flex;align-items:center;gap:20px;padding:12px 16px;font-family:'Segoe UI',system-ui,sans-serif">
      ${markSvg.replace('<svg ', '<svg style="height:108px;width:auto;display:block" ')}
      <div style="display:flex;flex-direction:column;justify-content:center">
        <div style="font-size:48px;font-weight:800;line-height:50px;letter-spacing:-0.025em;color:${ink}">Raahi</div>
        <div style="margin-top:6px;font-size:19px;font-weight:500;letter-spacing:0.015em;color:${sub}">Har Kadam, Aapke Saath.</div>
      </div>
    </body></html>
  `);
  await p.screenshot({ path: path.join(BRAND_DIR, name), omitBackground: true });
  await p.close();
}

// 3. Render visual Research Board overview snippet from Rahi-research/Board.md for Slide 06
{
  const p = await browser.newPage({ viewport: { width: 920, height: 560 }, deviceScaleFactor: 2 });
  await p.setContent(`
    <html><body style="margin:0;background:#F8FAFC;font-family:'Segoe UI',sans-serif;padding:22px">
      <div style="background:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;padding:20px;box-shadow:0 4px 18px rgba(15,23,42,0.05)">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #E2E8F0;padding-bottom:12px;margin-bottom:16px">
          <div>
            <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;color:#1E3A8A">RAAHI RESEARCH BOARD · FIGJAM DOCUMENTATION</div>
            <div style="font-size:18px;font-weight:700;color:#0F172A;margin-top:2px">Product Discovery, UX Research & Strategy (40 Sections)</div>
          </div>
          <span style="background:#FFFBEB;color:#B45309;font-size:11px;font-weight:600;padding:4px 10px;border-radius:6px;border:1px solid #FDE68A">Pre-Fieldwork Plan</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">
          ${[
            ['01–08 · Product', 'Brief, Food/Ride/Stay, Problem, Stakeholders', '#DDEEFF', '#1E3A8A'],
            ['09–16 · Research', 'Target Users, Competitor Patterns, Questionnaires', '#FFF0AF', '#92400E'],
            ['17–24 · Synthesis', 'Surveys, Affinity Notes, Proto-Personas, Journeys', '#FFDDEB', '#9D174D'],
            ['25–40 · Flows & Plan', 'IA, Customer & Provider Flows, Usability Metrics', '#D6F5E2', '#166534'],
          ]
            .map(
              ([h, b, bg, fg]) => `
            <div style="background:${bg};border-radius:10px;padding:12px">
              <div style="font-size:12px;font-weight:700;color:${fg}">${h}</div>
              <div style="font-size:11px;color:#1E293B;margin-top:6px;line-height:1.4">${b}</div>
            </div>`,
            )
            .join('')}
        </div>
        <div style="margin-top:16px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
          ${[
            ['Assumption vs. Fact Tagging', 'Every cluster explicitly separates product facts from unvalidated field assumptions.'],
            ['Non-Commission Boundary', 'Designed around peer-to-peer connection clarity rather than full delivery or escrow.'],
            ['Ready for Field Testing', 'Includes interview guides, bilingual survey & 4-category moderation flows.'],
          ]
            .map(
              ([h, b]) => `
            <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:10px">
              <div style="font-size:12px;font-weight:600;color:#0F172A">${h}</div>
              <div style="font-size:11px;color:#475569;margin-top:4px;line-height:1.35">${b}</div>
            </div>`,
            )
            .join('')}
        </div>
      </div>
    </body></html>
  `);
  await p.screenshot({ path: path.join(BRAND_DIR, 'research_board_preview.png') });
  await p.close();
}

// 4. Render 5 Competitor Brand Badges (Zomato, Homefoodi, BlaBlaCar, Airbnb, MakeMyTrip)
{
  const competitors = [
    { name: 'zomato', label: 'Zomato', bg: '#E23744', fg: '#FFFFFF', italic: true },
    { name: 'homefoodi', label: 'Homefoodi', bg: '#F97316', fg: '#FFFFFF', italic: false },
    { name: 'blablacar', label: 'BlaBlaCar', bg: '#00AFF5', fg: '#FFFFFF', italic: false },
    { name: 'airbnb', label: 'airbnb', bg: '#FF385C', fg: '#FFFFFF', italic: false },
    { name: 'makemytrip', label: 'make my trip', bg: '#EB2026', fg: '#FFFFFF', italic: false },
  ];
  for (const c of competitors) {
    const p = await browser.newPage({ viewport: { width: 220, height: 64 }, deviceScaleFactor: 2 });
    await p.setContent(`
      <html><body style="margin:0;background:transparent;display:flex;align-items:center;justify-content:center;width:220px;height:64px;font-family:'Segoe UI',sans-serif">
        <div style="background:${c.bg};color:${c.fg};font-size:21px;font-weight:800;${
      c.italic ? 'font-style:italic;' : ''
    }letter-spacing:-0.02em;padding:9px 20px;border-radius:10px;box-shadow:0 2px 6px rgba(15,23,42,0.12)">${c.label}</div>
      </body></html>
    `);
    await p.screenshot({ path: path.join(BRAND_DIR, `comp_${c.name}.png`), omitBackground: true });
    await p.close();
  }
}

// 5. Capture additional V2 mobile screenshots (AI Assistant, Splash logo, Provider Verification, Category Picker)
{
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();

  // Splash (with latest Raahi R lettermark + Har Kadam, Aapke Saath)
  await page.goto(`${BASE}/splash`, { waitUntil: 'domcontentloaded' });
  await sleep(600);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'mob_splash_new.png') });
  console.log('Screenshot: mob_splash_new.png');

  // Customer AI Assistant open drawer on /app/food
  await page.goto(`${BASE}/app/food`, { waitUntil: 'domcontentloaded' });
  await sleep(650);
  await page.getByRole('button', { name: 'Open Raahi AI Assistant' }).click();
  await sleep(550);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'mob_ai_assistant.png') });
  console.log('Screenshot: mob_ai_assistant.png');

  // Sign in as verified provider Meera to capture Category Picker & Provider Verification
  await page.goto(`${BASE}/auth`, { waitUntil: 'domcontentloaded' });
  await page.getByLabel(/mobile number/i).fill('9826044556');
  await page.getByRole('button', { name: /send 6-digit otp/i }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.waitForURL(/\/provider$/);

  await page.goto(`${BASE}/provider/services/new`, { waitUntil: 'domcontentloaded' });
  await sleep(450);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'mob_provider_categories.png') });
  console.log('Screenshot: mob_provider_categories.png');

  await page.goto(`${BASE}/provider/verification`, { waitUntil: 'domcontentloaded' });
  await sleep(450);
  await page.screenshot({ path: path.join(SHOTS_DIR, 'mob_provider_verify.png') });
  console.log('Screenshot: mob_provider_verify.png');

  await ctx.close();
}

await browser.close();
console.log('ALL_V2_BRAND_AND_SHOTS_READY');
