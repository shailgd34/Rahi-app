import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import ffmpegStatic from 'ffmpeg-static';

const require = createRequire('e:/Rahi App/package.json');
const { chromium } = require('playwright');

const BASE = 'http://localhost:5173';
const PRES_DIR = 'e:/Rahi App/presentation';
const SHOTS_DIR = path.join(PRES_DIR, 'screenshots');
const VID_DIR = path.join(PRES_DIR, 'videos');
const TMP_VID = path.join(VID_DIR, '_raw');
const FFMPEG = ffmpegStatic;
const VIDEOS_ONLY = process.argv.includes('--videos-only');
const ADMIN_ONLY = process.argv.includes('--admin-only');

fs.mkdirSync(SHOTS_DIR, { recursive: true });
fs.mkdirSync(VID_DIR, { recursive: true });
fs.mkdirSync(TMP_VID, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function transcodeToMp4(webmPath, outName) {
  const mp4Path = path.join(VID_DIR, `${outName}.mp4`);
  const posterPath = path.join(VID_DIR, `${outName}_poster.png`);
  execFileSync(FFMPEG, [
    '-y',
    '-i',
    webmPath,
    '-vf',
    'scale=trunc(iw/2)*2:trunc(ih/2)*2',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '22',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    mp4Path,
  ], { stdio: 'ignore' });
  execFileSync(FFMPEG, [
    '-y',
    '-ss',
    '00:00:01.0',
    '-i',
    mp4Path,
    '-frames:v',
    '1',
    posterPath,
  ], { stdio: 'ignore' });
  console.log(`Video ready: ${outName}.mp4 + poster`);
}

const browser = await chromium.launch();

// =========================================================================
// 1. MOBILE SCREENSHOTS (393x852 @ 2x)
// =========================================================================
if (!VIDEOS_ONLY && !ADMIN_ONLY) {
  const ctx = await browser.newContext({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();

  const shot = async (name) => {
    await sleep(450);
    await page.screenshot({ path: path.join(SHOTS_DIR, `${name}.png`) });
    console.log(`Screenshot: ${name}.png`);
  };

  // Onboarding
  await page.goto(`${BASE}/onboarding`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: /find food/i }).waitFor();
  await shot('mob_onboarding');

  // Role selection
  await page.goto(`${BASE}/role`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: /choose your role/i }).waitFor();
  await shot('mob_role');

  // Guest Customer Discovery (Food, Ride, Stay)
  await page.goto(`${BASE}/app/food`, { waitUntil: 'domcontentloaded' });
  await sleep(650);
  await shot('mob_food_home');

  await page.goto(`${BASE}/app/ride`, { waitUntil: 'domcontentloaded' });
  await sleep(550);
  await shot('mob_ride_home');

  await page.goto(`${BASE}/app/stay`, { waitUntil: 'domcontentloaded' });
  await sleep(550);
  await shot('mob_stay_home');

  // Guest Listing Preview (blurred sensitive info + sticky Login bar)
  await page.goto(`${BASE}/app/listings/lst-stay-1`, { waitUntil: 'domcontentloaded' });
  await sleep(550);
  await shot('mob_listing_locked');

  // Customer Login & ₹9 Checkout + Unlocked Contact
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.getByRole('button', { name: /send 6-digit otp/i }).click();
  await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
  await sleep(500);
  await page.getByRole('button', { name: /unlock contact · ₹9/i }).click();
  await page.waitForURL(/\/app\/checkout\//);
  await sleep(450);
  await shot('mob_checkout_unlock');

  await page.getByRole('button', { name: /pay ₹9/i }).click();
  await page.getByRole('button', { name: /view contact details/i }).click();
  await page.waitForURL(/\/app\/listings\//);
  await sleep(450);
  await shot('mob_listing_unlocked');

  // Refer & Earn screen
  await page.goto(`${BASE}/app/account/refer`, { waitUntil: 'domcontentloaded' });
  await sleep(550);
  await shot('mob_refer_earn');

  // Guest Provider Dashboard Preview (3-step journey)
  await ctx.clearCookies();
  const pCtx = await browser.newContext({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 2,
  });
  const pPage = await pCtx.newPage();
  await pPage.goto(`${BASE}/provider`, { waitUntil: 'domcontentloaded' });
  await pPage.getByRole('heading', { name: /start earning with raahi/i }).first().waitFor();
  await sleep(550);
  await pPage.screenshot({ path: path.join(SHOTS_DIR, 'mob_provider_guest.png') });
  console.log('Screenshot: mob_provider_guest.png');

  // Verified Provider Dashboard (Meera) & Food AI Wizard
  await pPage.goto(`${BASE}/auth`, { waitUntil: 'domcontentloaded' });
  await pPage.getByLabel(/mobile number/i).fill('9826044556');
  await pPage.getByRole('button', { name: /send 6-digit otp/i }).click();
  await pPage.getByRole('button', { name: 'Continue', exact: true }).click();
  await pPage.waitForURL(/\/provider$/);
  await sleep(550);
  await pPage.screenshot({ path: path.join(SHOTS_DIR, 'mob_provider_dash.png') });
  console.log('Screenshot: mob_provider_dash.png');

  await pPage.goto(`${BASE}/provider/services/new/food`, { waitUntil: 'domcontentloaded' });
  await sleep(500);
  await pPage.screenshot({ path: path.join(SHOTS_DIR, 'mob_provider_wizard.png') });
  console.log('Screenshot: mob_provider_wizard.png');

  await pCtx.close();
  await ctx.close();
}

// =========================================================================
// 2. ADMIN PORTAL SCREENSHOTS (1440x900)
// =========================================================================
if (!VIDEOS_ONLY) {
  const aCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const aPage = await aCtx.newPage();

  await aPage.goto(`${BASE}/admin-portal/login`, { waitUntil: 'domcontentloaded' });
  await aPage.getByRole('heading', { name: /welcome back\./i }).waitFor();
  await sleep(600);
  await aPage.screenshot({ path: path.join(SHOTS_DIR, 'adm_login.png') });
  console.log('Screenshot: adm_login.png');

  await aPage.getByLabel(/work email/i).fill('admin@rahi.in');
  await aPage.getByLabel(/^password$/i).fill('RahiAdmin@2026');
  await aPage.getByRole('button', { name: 'Sign in', exact: true }).click();
  await aPage.waitForURL(/\/admin-portal\/two-factor/);
  await aPage.getByLabel(/authenticator code/i).fill('654321');
  await aPage.getByRole('button', { name: /verify & enter portal/i }).click();
  await aPage.waitForURL(/\/admin-portal\/dashboard/);
  await sleep(1400);
  await aPage.screenshot({ path: path.join(SHOTS_DIR, 'adm_dashboard.png') });
  console.log('Screenshot: adm_dashboard.png');

  await aPage.goto(`${BASE}/admin-portal/verifications`, { waitUntil: 'domcontentloaded' });
  await aPage.getByText('Meera Joshi').first().click();
  await aPage.waitForURL(/\/admin\/verifications\//);
  await sleep(450);
  await aPage.screenshot({ path: path.join(SHOTS_DIR, 'adm_verifications.png') });
  console.log('Screenshot: adm_verifications.png');

  await aPage.goto(`${BASE}/admin-portal/support`, { waitUntil: 'domcontentloaded' });
  await sleep(450);
  await aPage.screenshot({ path: path.join(SHOTS_DIR, 'adm_support.png') });
  console.log('Screenshot: adm_support.png');

  await aPage.goto(`${BASE}/admin/listings/lst-stay-1`, { waitUntil: 'domcontentloaded' });
  await sleep(400);
  await aPage.getByRole('tab', { name: /moderation/i }).click();
  await sleep(450);
  await aPage.screenshot({ path: path.join(SHOTS_DIR, 'adm_listing_mod.png') });
  console.log('Screenshot: adm_listing_mod.png');

  await aCtx.close();
}

// =========================================================================
// 3. VIDEO RECORDING 1: Customer Discovery -> ₹9 Unlock -> Revealed Details
// =========================================================================
if (!ADMIN_ONLY) {
  const vCtx = await browser.newContext({
    viewport: { width: 393, height: 852 },
    recordVideo: { dir: TMP_VID, size: { width: 393, height: 852 } },
  });
  const vPage = await vCtx.newPage();
  const vid = vPage.video();

  await vPage.goto(`${BASE}/app/food`, { waitUntil: 'domcontentloaded' });
  await sleep(900);
  await vPage.getByRole('tab', { name: /stay/i }).click();
  await sleep(900);
  await vPage.goto(`${BASE}/app/listings/lst-stay-1`, { waitUntil: 'domcontentloaded' });
  await sleep(900);
  await vPage.getByRole('button', { name: 'Login', exact: true }).click();
  await sleep(600);
  await vPage.getByRole('button', { name: /send 6-digit otp/i }).click();
  await sleep(600);
  await vPage.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
  await sleep(800);
  await vPage.getByRole('button', { name: /unlock contact · ₹9/i }).click();
  await vPage.waitForURL(/\/app\/checkout\//);
  await sleep(900);
  await vPage.getByRole('button', { name: /pay ₹9/i }).click();
  await sleep(1100);
  await vPage.getByRole('button', { name: /view contact details/i }).click();
  await sleep(1200);

  await vCtx.close();
  transcodeToMp4(await vid.path(), 'customer_unlock_journey');
}

// =========================================================================
// 4. VIDEO RECORDING 2: Service Provider Dashboard & AI Food Wizard
// =========================================================================
if (!ADMIN_ONLY) {
  const pCtx = await browser.newContext({
    viewport: { width: 393, height: 852 },
    recordVideo: { dir: TMP_VID, size: { width: 393, height: 852 } },
  });
  const pPage = await pCtx.newPage();
  const vid = pPage.video();

  await pPage.goto(`${BASE}/provider`, { waitUntil: 'domcontentloaded' });
  await sleep(1000);
  await pPage.goto(`${BASE}/auth`, { waitUntil: 'domcontentloaded' });
  await pPage.getByLabel(/mobile number/i).fill('9826044556');
  await pPage.getByRole('button', { name: /send 6-digit otp/i }).click();
  await sleep(500);
  await pPage.getByRole('button', { name: 'Continue', exact: true }).click();
  await pPage.waitForURL(/\/provider$/);
  await sleep(1000);
  await pPage.goto(`${BASE}/provider/services/new`, { waitUntil: 'domcontentloaded' });
  await sleep(900);
  await pPage.goto(`${BASE}/provider/services/new/food`, { waitUntil: 'domcontentloaded' });
  await sleep(900);
  await pPage.getByRole('button', { name: /add with ai/i }).first().click();
  await sleep(900);
  await pPage.getByPlaceholder(/ya yahan likhein|or type your reply/i).fill('Poha');
  await pPage.getByRole('button', { name: 'Send reply' }).click();
  await sleep(1100);

  await pCtx.close();
  transcodeToMp4(await vid.path(), 'provider_ai_listing');
}

// =========================================================================
// 5. VIDEO RECORDING 3: Admin Portal Overview, KYC & Support Inbox
// =========================================================================
{
  const aCtx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: TMP_VID, size: { width: 1280, height: 720 } },
  });
  const aPage = await aCtx.newPage();
  const vid = aPage.video();

  await aPage.goto(`${BASE}/admin-portal/login`, { waitUntil: 'domcontentloaded' });
  await sleep(700);
  await aPage.getByLabel(/work email/i).fill('admin@rahi.in');
  await aPage.getByLabel(/^password$/i).fill('RahiAdmin@2026');
  await aPage.getByRole('button', { name: 'Sign in', exact: true }).click();
  await aPage.waitForURL(/\/admin-portal\/two-factor/);
  await sleep(500);
  await aPage.getByLabel(/authenticator code/i).fill('654321');
  await aPage.getByRole('button', { name: /verify & enter portal/i }).click();
  await aPage.waitForURL(/\/admin-portal\/dashboard/);
  await sleep(1300);
  await aPage.getByRole('link', { name: 'Verifications', exact: true }).click();
  await sleep(700);
  await aPage.getByText('Meera Joshi').first().click();
  await sleep(1300);
  await aPage.getByRole('link', { name: 'Support & Disputes', exact: true }).click();
  await sleep(1300);

  await aCtx.close();
  transcodeToMp4(await vid.path(), 'admin_portal_ops');
}

await browser.close();
fs.rmSync(TMP_VID, { recursive: true, force: true });
console.log('ALL_MEDIA_CAPTURED');
