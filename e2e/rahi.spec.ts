import { expect, test } from '@playwright/test';

test.describe('Rahi End-to-End Marketplace Flows', () => {
  test('Customer onboarding, discovery, Stay commission booking with OTP/QR, and messaging flow', async ({ page, isMobile }) => {
    await page.goto('/onboarding');
    // Light-mode diagonal floating cards onboarding with transparent SVG globe & animated multi-heading hero copy
    await expect(page.getByRole('heading', { name: /(everything nearby\.|fresh meals, quick rides\.|explore, book & earn\.)/i })).toBeVisible();
    await page.getByRole('button', { name: /show slide 2/i }).click();
    await expect(page.getByRole('heading', { name: /fresh meals, quick rides\./i })).toBeVisible();
    await expect(page.getByText('Near You')).toBeVisible();
    await page.screenshot({ path: 'C:/Users/asus s/.gemini/antigravity/brain/f9044e0a-a8d3-4334-85d4-12f87ab20629/qa_evidence/onboarding_globe.png' });
    await page.getByRole('button', { name: /get started/i }).click();

    // Language Selection after onboarding -> compact 2-column native-script grid
    await expect(page).toHaveURL(/\/language/);
    await expect(page.getByRole('heading', { name: /choose your language/i })).toBeVisible();
    await expect(page.getByRole('radio', { name: /हिन्दी/i })).toBeVisible();
    await page.screenshot({ path: 'C:/Users/asus s/.gemini/antigravity/brain/f9044e0a-a8d3-4334-85d4-12f87ab20629/qa_evidence/language_grid_screen.png' });
    await page.getByRole('button', { name: /continue/i }).click();

    // Updated Role Selection Page -> opens Role-Specific Bottom Sheet -> Start Exploring navigates to Customer discovery
    await expect(page).toHaveURL(/\/role/);
    await expect(page.getByRole('heading', { name: /how would you like to use raahi\?/i })).toBeVisible();
    await expect(page.getByText('You can switch roles anytime.').first()).toBeVisible();
    await page.screenshot({ path: 'C:/Users/asus s/.gemini/antigravity/brain/f9044e0a-a8d3-4334-85d4-12f87ab20629/qa_evidence/role_selection_illustrated.png' });
    await page.getByRole('radio', { name: /user/i }).click();
    await expect(page.getByRole('heading', { name: /explore with raahi/i })).toBeVisible();
    await page.getByRole('button', { name: 'Start Exploring', exact: true }).click();

    // Guest Customer Homepage (browsing works without auth)
    await expect(page).toHaveURL(/\/app(?:\/(?:food|ride|stay))?$/);
    if (isMobile) {
      await page.getByRole('tab', { name: /stay/i }).click();
      await expect(page).toHaveURL(/\/app\/stay/);
      await expect(page.getByText(/find your home away from home/i)).toBeVisible();
      await page.getByRole('tab', { name: /food/i }).click();
      await expect(page).toHaveURL(/\/app\/food/);
      await expect(page.getByText(/ghar ka khana, closer to home/i)).toBeVisible();
      await page.getByRole('button', { name: /open menu/i }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.getByRole('button', { name: /close menu/i }).click();
      await page.getByRole('tab', { name: /stay/i }).click();
      await expect(page).toHaveURL(/\/app\/stay/);
    } else {
      await page.goto('/app/stay');
    }

    // Guest opens listing details preview with protected sensitive details and sticky Book Stay CTA
    await page.locator('a[href="/app/listings/lst-stay-1"]').first().click();
    await expect(page).toHaveURL(/\/app\/listings\/lst-stay-1/);
    await expect(page.getByText(/exact address hidden/i)).toBeVisible();
    await expect(page.getByText(/after booking/i)).toBeVisible();
    await page.getByRole('button', { name: /book stay/i }).click();

    await expect(page.getByRole('heading', { name: 'Continue with Raahi' })).toBeVisible();
    await page.getByLabel(/mobile number/i).fill('9826011223');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Verify your mobile number' })).toBeVisible();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();

    // Redirects smoothly into Stay Checkout after authentication
    await expect(page).toHaveURL(/\/app\/checkout\/lst-stay-1/);
    await page.goto('/app/listings/lst-stay-1');
    await expect(page.locator('h1').first()).toBeVisible();
    const typography = await page.evaluate(() => ({
      body: getComputedStyle(document.body).fontFamily,
      heading: getComputedStyle(document.querySelector('h1')!).fontFamily,
    }));
    expect(typography.body).toMatch(/General Sans/i);
    expect(typography.heading).toMatch(/Manrope/i);

    const noOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(noOverflow).toBe(true);

    // Top Back / Share / Save buttons aligned on same row with 44px CSS touch target
    await expect(page.getByRole('button', { name: 'Back' })).toHaveCount(1);
    const backBox = await page.getByRole('button', { name: 'Back' }).boundingBox();
    const saveButton = page.getByRole('button', { name: /save listing|remove from saved/i }).first();
    const saveHeight = await saveButton.evaluate((el) => (el as HTMLElement).offsetHeight);
    expect(saveHeight).toBeGreaterThanOrEqual(44);
    const saveBox = await saveButton.boundingBox();
    expect(Math.abs((backBox?.y ?? 0) - (saveBox?.y ?? 0))).toBeLessThanOrEqual(2);

    // Carousel pagination switches slide and image click opens full-screen gallery
    const secondDot = page.getByRole('tab', { name: /view photo 2 of/i });
    await expect(secondDot).toBeVisible();
    await secondDot.click();
    await expect(secondDot).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('button', { name: /open full-screen photo 2/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: /close full-screen gallery/i }).click();

    await expect(page.getByRole('button', { name: /book stay/i })).toBeVisible();
    await page.getByRole('button', { name: /book stay/i }).click();
    await expect(page).toHaveURL(/\/app\/checkout\/lst-stay-1/);
    await expect(page.getByRole('heading', { name: 'Confirm Booking', exact: true })).toBeVisible();
    await page.getByRole('button', { name: /^pay ₹/i }).click();
    await expect(page.getByRole('heading', { name: /you're booked!/i })).toBeVisible();
    await expect(page.getByText(/your stay is confirmed\./i)).toBeVisible();
    await page.getByRole('button', { name: /view your booking/i }).click();
    await expect(page).toHaveURL(/\/app\/bookings\//);
    await expect(page.getByText('4-Digit OTP', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /show qr/i })).toBeVisible();
    await page.getByRole('button', { name: /show qr/i }).click();
    await expect(page.getByRole('img', { name: /scannable qr code/i })).toBeVisible();
    await page.getByRole('button', { name: /close dialog/i }).click();

    // Tap Home pill on Booking Tracking -> returns directly to Stay homepage & displays Active Booking Tracker
    await expect(page.getByRole('button', { name: /^home$/i })).toBeVisible();
    await page.getByRole('button', { name: /^home$/i }).click();
    await expect(page).toHaveURL(/\/app\/stay/);
    const tracker = page.getByRole('button', { name: /track active stay booking/i });
    await expect(tracker).toBeVisible();

    // Tapping Active Booking Tracker reopens the tracking screen; browser Back must not return to checkout
    await tracker.click();
    await expect(page).toHaveURL(/\/app\/bookings\//);
    await page.goBack();
    await expect(page).not.toHaveURL(/\/app\/checkout\//);

    // Reopen tracking screen and open provider chat
    await page.getByRole('button', { name: /track active stay booking/i }).click();
    await expect(page).toHaveURL(/\/app\/bookings\//);
    await page.getByRole('button', { name: /chat with provider/i }).click();

    await expect(page).toHaveURL(/\/app\/messages/);
  });

  test('Provider role switching and Admin console moderation', async ({ page }) => {
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9826044556');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Verify your mobile number' })).toBeVisible();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/provider/);
    await expect(page.getByRole('heading', { name: /namaste, meera/i })).toBeVisible();

    // Open Admin Console and inspect verifications
    await page.goto('/admin');
    await page.getByRole('button', { name: /sign in to admin console/i }).click();
    await expect(page.getByRole('heading', { name: /operations overview/i })).toBeVisible();
    await page.getByRole('button', { name: /verifications/i }).click();
    await expect(page.getByText(/verma weekend kitchen/i)).toBeVisible();
  });

  test('iPhone 16 Preview, Clean Export, Screen Board, and Mobile Viewport Isolation', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/preview?route=/auth');
    if (isMobile) {
      // Real mobile device must NOT display desktop hardware toolbar or nested mockup
      await expect(page.getByLabel('Device preview controls')).toHaveCount(0);
    } else {
      await expect(page.getByLabel('Device preview controls')).toBeVisible();
      await page.getByRole('button', { name: /clean 393×852 export/i }).click();
      await expect(page.getByRole('button', { name: /exit clean export/i })).toBeVisible();
    }

    await page.goto('/screen-board');
    await expect(page.getByRole('heading', { name: /rahi — complete mobile application ui/i })).toBeVisible();
    await page.getByRole('button', { name: /zoom in/i }).click();

    await page.goto('/design-system');
    await expect(page.getByRole('heading', { name: /rahi design system/i })).toBeVisible();

    await page.goto('/screen-explorer');
    await expect(page.getByRole('heading', { name: /rahi screen explorer/i })).toBeVisible();
  });

  test('Chat module, Service Features, Notifications, Wallet, and Account module screens', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 393, height: 852 });

    // Customer login (complete demo user redirects directly to /app)
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9826011223');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/app/);

    // 1. Service Detail Modules (Food, Travel & Stay) + zero horizontal overflow
    await page.goto('/app/listings/lst-food-1');
    await expect(page.getByRole('heading', { name: 'Availability' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Food Details' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Allergens' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Provider', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await page.goto('/app/listings/lst-ride-1');
    await expect(page.getByRole('heading', { name: 'Route' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Vehicle Details' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ride Preferences' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Driver', exact: true })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Recommended Rides' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await page.goto('/app/listings/lst-stay-2');
    await expect(page.getByRole('heading', { name: 'Property Highlights' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Property Details' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Amenities' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Property Rules' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Owner', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // 2. Chat List -> Individual Chat -> Send Message -> Voice Recorder
    await page.goto('/app/messages');
    await expect(page.getByRole('heading', { name: 'Chats', exact: true })).toBeVisible();
    await page.getByRole('button', { name: /meera joshi/i }).click();
    await expect(page.getByPlaceholder('Type a message')).toBeVisible();
    await page.getByPlaceholder('Type a message').fill('Looking forward to picking this up');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByText('Looking forward to picking this up')).toBeVisible();

    await page.getByRole('button', { name: 'Record voice message' }).first().click();
    await expect(page.getByRole('heading', { name: 'Voice Message' })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel voice recording' }).click();

    // 3. Notifications & Notification Settings
    await page.goto('/app/notifications');
    await expect(page.getByRole('heading', { name: 'Notifications' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Today', exact: true })).toBeVisible();
    await page.getByRole('tab', { name: 'Food', exact: true }).click();
    await expect(page.getByText('Puri Sabji · 1 plate')).toBeVisible();
    await page.getByRole('tab', { name: 'Ride', exact: true }).click();
    await expect(page.getByText('Indore → Bhopal')).toBeVisible();
    await page.getByRole('tab', { name: 'Stay', exact: true }).click();
    await expect(page.getByText('Family Stay · 26 Dec')).toBeVisible();
    await page.getByRole('tab', { name: 'All', exact: true }).click();
    await page.getByRole('button', { name: 'Mark all as read' }).click();
    await expect(page.getByRole('button', { name: 'Mark all as read' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Notification settings' }).click();
    await expect(page).toHaveURL(/\/app\/notifications\/settings/);
    await expect(page.getByRole('heading', { name: 'Notification Settings' })).toBeVisible();

    // 4. Account, Premium WalletCard, Refer & Earn & Connected Account Subpages
    await page.goto('/app/profile');
    await expect(page.getByRole('heading', { name: 'Account' })).toBeVisible();
    await expect(page.getByText('Raahi Wallet')).toBeVisible();
    await expect(page.getByText('Available balance')).toBeVisible();
    await expect(page.getByRole('link', { name: /refer & earn/i })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await page.getByRole('link', { name: /refer & earn/i }).click();
    await expect(page).toHaveURL(/\/app\/account\/refer/);
    await expect(page.getByRole('heading', { name: 'Refer & Earn' })).toBeVisible();
    await expect(page.getByText('Good things are better shared.')).toBeVisible();
    await expect(page.getByRole('heading', { name: /invite friends\. earn/i })).toBeVisible();
    await expect(page.getByText('RAAHI-AARAV72')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Invite Friends' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Share on WhatsApp' })).toBeVisible();
    await page.getByRole('link', { name: /referral history/i }).click();
    await expect(page).toHaveURL(/\/app\/account\/refer\/history/);
    await expect(page.getByRole('heading', { name: 'Referral History' })).toBeVisible();
    await expect(page.getByRole('tab', { name: /all/i })).toBeVisible();
    await page.getByRole('tab', { name: /pending/i }).click();
    await expect(page.getByText('Ankit Patel')).toBeVisible();
    await page.getByRole('tab', { name: /rewarded/i }).click();
    await expect(page.getByText('Rohan Verma')).toBeVisible();

    await page.goto('/app/wallet');
    await expect(page.getByRole('heading', { name: 'Wallet' })).toBeVisible();
    await expect(page.getByRole('link', { name: /refer & earn ₹100/i })).toBeVisible();
    await expect(page.getByText('Referral Reward — Rohan Verma')).toBeVisible();
    await page.goto('/app/account/contacts');
    await expect(page).toHaveURL(/\/app\/bookings/);
    await expect(page.getByRole('heading', { name: 'My Bookings' })).toBeVisible();
    await page.goto('/app/account/addresses');
    await expect(page.getByRole('heading', { name: 'Saved Addresses' })).toBeVisible();
    await page.goto('/app/account/privacy');
    await expect(page.getByRole('heading', { name: 'Privacy & Security' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Your privacy matters' })).toBeVisible();
    await expect(page.getByText(/developer & network simulator/i)).toHaveCount(0);
    await expect(page.getByRole('link', { name: /contact & booking privacy|contact privacy/i })).toBeVisible();

    await page.goto('/app/account/support');
    await expect(page.getByRole('heading', { name: 'Help & Support' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'How can we help?' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Frequently Asked Questions' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Still need help?' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // 5. Voice Assistant UI & Module FilterBottomSheet checks (Food, Travel, Stay)
    await page.goto('/app/food');
    await expect(page.getByText('Indore, MP')).toBeVisible();
    await page.getByRole('button', { name: 'Filters' }).click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
    await page.getByRole('radio', { name: 'Veg', exact: true }).click();
    await page.getByRole('button', { name: /show results/i }).click();
    await expect(page.getByRole('button', { name: /filters \(1\)/i })).toBeVisible();

    // Custom Calendar DatePicker & Explore Categories checks on Travel and Stay
    await page.goto('/app/ride');
    await expect(page.getByRole('button', { name: 'Electric' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Auto' })).toBeVisible();
    await page.getByRole('button', { name: 'Auto' }).click();
    await expect(page.getByText('Electric Auto').first()).toBeVisible();
    await page.getByRole('button', { name: 'Show All' }).click();
    await page.getByRole('button', { name: 'Travel date' }).click();
    await expect(page.getByRole('dialog', { name: 'Select travel date' })).toBeVisible();
    await page.getByRole('button', { name: 'Tomorrow', exact: true }).click();
    await page.getByRole('button', { name: 'Confirm Date' }).click();
    await expect(page.getByRole('dialog', { name: 'Select travel date' })).toHaveCount(0);

    await page.goto('/app/stay');
    await expect(page.getByRole('button', { name: '2BHK' })).toBeVisible();
    await expect(page.getByRole('button', { name: '4BHK' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Hall' })).toBeVisible();
    await page.getByRole('button', { name: '4BHK' }).click();
    await expect(page.getByText('4BHK Flat').first()).toBeVisible();

    await page.goto('/app/food');

    await page.getByRole('button', { name: /voice search/i }).click();
    await expect(page.getByRole('heading', { name: 'Rahi Assistant' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'How can I help you?' })).toBeVisible();
    await page.getByRole('button', { name: /find food nearby/i }).click();
    await expect(page.getByText(/ask again/i)).toBeVisible();
    await page.getByRole('button', { name: /close rahi assistant/i }).click();
  });

  test('Complete Service Provider flow at mobile 393x852 viewport (Direct Dashboard, AI Assistant, 4-Step Forms, Checkout, Manage, Account)', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 393, height: 852 });

    // 1. Guest Provider Preview & Updated Role Selection -> Role Bottom Sheet -> Provider Auth -> Profile Completion
    await page.goto('/provider');
    await expect(page).toHaveURL(/\/provider$/);
    await expect(page.getByLabel(/change service location/i)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Start earning with Raahi' }).first()).toBeVisible();
    await expect(page.getByText('Food, Stay or Ride — your choice.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Add Service' })).toBeVisible();

    await page.goto('/role');
    await expect(page.getByRole('heading', { name: /how would you like to use raahi\?/i })).toBeVisible();
    await page.getByRole('radio', { name: /service provider/i }).click();
    await expect(page.getByRole('heading', { name: /start earning with raahi/i })).toBeVisible();
    await page.getByRole('button', { name: 'Become a Provider', exact: true }).click();

    // Navigates straight to Passwordless Provider Auth -> 2-step Registration & Verification
    await expect(page).toHaveURL(/\/auth$/);
    await expect(page.getByRole('heading', { name: /sign in or register/i })).toBeVisible();
    await page.getByLabel(/mobile number/i).fill('9826099111');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Verify your mobile number' })).toBeVisible();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/provider\/register|\/complete-profile/);
    await expect(page.getByRole('heading', { name: 'Complete your profile' })).toBeVisible();
    await page.getByLabel(/full name/i).fill('Aarti Sharma');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Verify your identity' })).toBeVisible();
    await expect(page.getByRole('radio', { name: /aadhaar verification/i })).toBeVisible();
    await expect(page.getByRole('radio', { name: /government id/i })).toBeVisible();
    await page.getByRole('radio', { name: /aadhaar verification/i }).click();
    await expect(page.getByText(/complete verification now/i)).toBeVisible();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByRole('heading', { name: /welcome aboard, aarti!/i })).toBeVisible();
    await expect(page.getByText(/identity verified/i)).toBeVisible();
    await page.getByRole('button', { name: "Let's Get Started", exact: true }).click();

    // Verified provider opens Food Wizard -> no pending verification gate -> AI Assistant works
    await expect(page).toHaveURL(/\/provider$/);
    await expect(page.getByText('Identity verification required')).toHaveCount(0);
    await page.goto('/provider/services/new/food');
    await expect(page.getByText(/raahi commission:/i)).toBeVisible();
    await expect(page.getByText('Enter a price to calculate earnings')).toBeVisible();
    await page.getByRole('button', { name: /add with ai/i }).first().click();
    await expect(page.getByRole('heading', { name: 'Rahi Assistant' })).toBeVisible();
    await page.getByRole('button', { name: 'Switch assistant language' }).click();
    await expect(page.getByRole('button', { name: 'Switch assistant language' })).toContainText(/हिन्दी|EN/);
    await page.getByPlaceholder(/ya yahan likhein|or type your reply/i).fill('Poha');
    await page.getByRole('button', { name: 'Send reply' }).click();
    await expect(page.getByText(/ek plate ki keemat kitni hai|what is the price per plate/i)).toBeVisible();
    await page.getByPlaceholder(/ya yahan likhein|or type your reply/i).fill('30 rupaye');
    await page.getByRole('button', { name: 'Send reply' }).click();
    await expect(page.getByText(/kitni plate available hain|how many plates are available/i)).toBeVisible();
    await page.getByPlaceholder(/ya yahan likhein|or type your reply/i).fill('20 plate');
    await page.getByRole('button', { name: 'Send reply' }).click();
    await page.getByRole('button', { name: 'Apply to Form' }).click();
    await expect(page).toHaveURL(/\/provider\/services\/new\/food/);
    await expect(page.getByText('Step 2 of 4')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Tell us about your food' })).toBeVisible();
    await expect(page.getByLabel(/what are you selling/i)).toHaveValue('Poha');

    // 3. Sign in as verified provider Meera Joshi -> direct /provider -> 4-step Food publish
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9826044556');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/provider$/);
    await expect(page.getByRole('heading', { name: /namaste, meera/i })).toBeVisible();
    await expect(page.getByText('Complete your profile')).toHaveCount(0);
    await expect(page.getByText('Total Views')).toBeVisible();
    await expect(page.getByText('Contact Unlocks', { exact: true })).toBeVisible();
    await expect(page.getByText('Saved Services')).toBeVisible();
    await expect(page.getByText('Active Services')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'My Services' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ratings & Reviews' })).toBeVisible();
    await expect(page.getByText('Puri Sabji')).toBeVisible();
    await expect(page.getByLabel('Provider navigation')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // Verify Provider Bookings & OTP Verification flow as Meera Joshi
    await page.goto('/provider/bookings');
    await expect(page.getByRole('heading', { name: 'Bookings', exact: true })).toBeVisible();
    await expect(page.getByText('RHI-BK-2041')).toBeVisible();
    await page.getByRole('button', { name: /verify otp \/ qr/i }).first().click();
    await page.getByLabel(/customer 4-digit otp/i).fill('4829');
    await page.getByRole('button', { name: 'Verify OTP', exact: true }).click();
    await expect(page.getByText(/verification successful/i)).toBeVisible();
    await page.getByRole('button', { name: 'Done', exact: true }).click();

    // Provider Verification screen & strict camera-only UI check
    await page.goto('/provider/verification');
    await expect(page.getByRole('heading', { name: 'Provider Verification' })).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(0);

    // Step 1 of 4 — Choose Service (Full-Width Landscape Image Cards: Food, Ride, Stay)
    await page.goto('/provider/services/new');
    await expect(page.getByRole('heading', { name: 'Add Service' })).toBeVisible();
    await expect(page.getByText('Step 1 of 4')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'What service are you offering?' })).toBeVisible();
    await expect(page.getByText('Offer homemade or prepared meals.')).toBeVisible();
    await expect(page.getByText('Share rides and available seats.')).toBeVisible();
    await expect(page.getByText('Offer rooms or accommodation.')).toBeVisible();
    await expect(page.getByText(/free to publish/i)).toHaveCount(0);
    await page.getByRole('radio', { name: /food/i }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();

    // Step 2 of 4 -> Step 3 of 4 -> Step 4 of 4 (Direct Free Publishing)
    await expect(page).toHaveURL(/\/provider\/services\/new\/food/);
    await expect(page.getByText('Step 2 of 4')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Tell us about your food' })).toBeVisible();
    await page.getByLabel(/what are you selling/i).fill('Kanda Poha Plate');
    await page.getByLabel(/pickup price per plate/i).fill('40');
    await page.getByRole('button', { name: 'No allergens' }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();

    await expect(page.getByText('Step 3 of 4')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Add photos' })).toBeVisible();
    await expect(page.getByText('0/4')).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
    await page.getByRole('button', { name: /take photo/i }).click();
    await page.getByRole('button', { name: 'Capture photo' }).click();
    await page.getByRole('button', { name: 'Use Photo' }).click();
    await expect(page.getByText('1/4')).toBeVisible();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();

    await expect(page.getByText('Step 4 of 4')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Review & Publish' })).toBeVisible();
    await expect(page.getByText(/free to publish/i)).toBeVisible();
    await page.getByRole('button', { name: 'Publish Service', exact: true }).click();
    await expect(page).toHaveURL(/\/provider\/services\/.+\/published/);
    await expect(page.getByRole('heading', { name: "You're live!" })).toBeVisible();
    await page.getByRole('button', { name: 'View My Services', exact: true }).click();
    await expect(page).toHaveURL(/\/provider\/services/);
    await expect(page.getByText('Kanda Poha Plate').first()).toBeVisible();
    await page.getByText('Kanda Poha Plate').first().click();

    // Manage Service, Quick Availability Sheet & Analytics
    await expect(page.getByRole('heading', { name: 'Manage Service' })).toBeVisible();
    await page.getByRole('button', { name: /availability/i }).first().click();
    await expect(page.getByRole('heading', { name: 'Update Availability' })).toBeVisible();
    await page.getByRole('button', { name: 'Save Availability' }).click();
    await expect(page.getByRole('heading', { name: 'Manage Service' })).toBeVisible();

    await page.getByRole('link', { name: 'Analytics' }).click();
    await expect(page.getByRole('heading', { name: 'Listing Performance' })).toBeVisible();
    await expect(page.getByText('Listing Views')).toBeVisible();

    // Ride & Stay 4-step check (starts on Step 2 of 4 directly)
    await page.goto('/provider/services/new/ride');
    await expect(page.getByText('Step 2 of 4')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Where is your ride going?' })).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(0);

    await page.goto('/provider/services/new/stay');
    await expect(page.getByText('Step 2 of 4')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Tell us about your stay' })).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(0);

    // My Services, Account, Documents, Vehicles, Reviews & Mode Switch
    await page.goto('/provider/services');
    await expect(page.getByRole('heading', { name: 'My Services' })).toBeVisible();
    await expect(page.getByText('Kanda Poha Plate').first()).toBeVisible();

    await page.goto('/provider/account');
    await expect(page.getByRole('heading', { name: 'Account' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await page.goto('/provider/account/documents');
    await expect(page.getByRole('heading', { name: 'My Documents' })).toBeVisible();

    await page.goto('/provider/account/vehicles');
    await expect(page.getByRole('heading', { name: 'My Vehicles' })).toBeVisible();

    await page.goto('/provider/account/reviews');
    await expect(page.getByRole('heading', { name: 'Reviews' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'All Reviews' })).toBeVisible();
    await page.getByRole('tab', { name: 'Empty State' }).click();
    await expect(page.getByText('No customer reviews yet')).toBeVisible();
    await page.getByRole('tab', { name: 'All Reviews' }).click();

    await page.goto('/provider');
    await page.getByRole('button', { name: 'Open menu' }).click();
    await expect(page.getByText('Switch to Customer')).toBeVisible();
    await expect(page.getByText('View Profile')).toBeVisible();
    await page.getByRole('button', { name: 'Close menu' }).click();

    await page.goto('/provider/account');
    await page.getByRole('button', { name: /switch to customer/i }).click();
    await expect(page).toHaveURL(/\/app$/);

    // 4. Verify State 1 -> State 2 (Draft) -> Ride & Stay free publishing on State 3
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9826099222');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/complete-profile/);
    await page.getByLabel(/full name/i).fill('Kiran Verma');
    await page.getByRole('button', { name: /save & continue/i }).click();
    await expect(page).toHaveURL(/\/app/);
    await page.goto('/app/profile');
    await page.getByRole('button', { name: /become a provider|switch to provider/i }).click();
    await expect(page).toHaveURL(/\/provider\/register/);
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Verify your identity' })).toBeVisible();
    await page.getByRole('button', { name: 'Verify Later', exact: true }).click();
    await expect(page).toHaveURL(/\/provider$/);
    await expect(page.getByRole('heading', { name: 'Start earning with Raahi' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Add Service' })).toBeVisible();
    await expect(page.getByText('Total Views')).toHaveCount(0);
    await expect(page.getByText('Complete your profile')).toBeVisible();

    // Save draft while unverified -> shows inside My Services on the restored provider dashboard
    await page.goto('/provider/services/new/food');
    await page.getByLabel(/what are you selling/i).fill('Dal Makhani Plate');
    await page.getByLabel(/price per plate/i).fill('120');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Add photos' })).toBeVisible();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Review & Publish' })).toBeVisible();
    await page.getByRole('button', { name: 'Save as Draft', exact: true }).click();
    await expect(page).toHaveURL(/\/provider$/);
    await expect(page.getByRole('heading', { name: 'My Services' })).toBeVisible();
    await expect(page.getByText('Dal Makhani Plate')).toBeVisible();

    // Verified Ride provider Rohan Verma publishes Ride directly without any listing fee checkout
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9893077881');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/provider$/);
    await page.goto('/provider/services/new/ride');
    await page.getByLabel(/price per seat/i).fill('350');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'Publish Service', exact: true }).click();
    await expect(page.getByRole('heading', { name: "You're live!" })).toBeVisible();

    // Verified Stay provider Sunita Deshmukh publishes Stay directly without any listing fee checkout
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9755099882');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/provider$/);
    await page.goto('/provider/services/new/stay');
    await page.getByLabel(/name of your place/i).fill('Clean Room Palasia');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'Publish Service', exact: true }).click();
    await expect(page.getByRole('heading', { name: "You're live!" })).toBeVisible();
    await page.getByRole('button', { name: 'Back to Dashboard', exact: true }).click();
    await expect(page).toHaveURL(/\/provider$/);
    await expect(page.getByRole('heading', { name: 'My Services' })).toBeVisible();
    await expect(page.getByText('Active Services')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ratings & Reviews' })).toBeVisible();
  });

  test('Enterprise Web Admin Portal: Laptop view, 2FA login, Dashboard charts, and RBAC enforcement', async ({
    page,
  }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Laptop hardware mockup view + direct portal link
    await page.goto('/admin-laptop');
    await expect(
      page.getByText('Raahi Admin Portal — Desktop Workstation Preview'),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: /open full admin panel/i }),
    ).toBeVisible();

    // 2. Protected route redirects unauthenticated admin to /admin-portal/login
    await page.goto('/admin-portal/dashboard');
    await expect(page).toHaveURL(/\/admin-portal\/login/);
    await expect(
      page.getByRole('heading', { name: /welcome back\./i }),
    ).toBeVisible();

    // 3. Super Admin sign-in + 2FA verification
    await page.getByLabel(/work email/i).fill('admin@rahi.in');
    await page.getByLabel(/^password$/i).fill('RahiAdmin@2026');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page).toHaveURL(/\/admin-portal\/two-factor/);
    await page.getByLabel(/authenticator code/i).fill('654321');
    await page.getByRole('button', { name: /verify & enter portal/i }).click();

    await expect(page).toHaveURL(/\/admin-portal\/dashboard/);
    await expect(page.getByRole('heading', { name: 'Overview', exact: true })).toBeVisible();
    await expect(page.getByText(/welcome back, siddharth\./i)).toBeVisible();
    await expect(page.getByText(/revenue overview/i)).toBeVisible();
    await expect(page.getByText('Booking Conversion')).toBeVisible();
    await expect(page.getByLabel('Action required')).toBeVisible();

    // 4. Customers, Service providers, Verifications & Service listings workspace checks
    await page.getByRole('link', { name: 'Customers' }).click();
    await expect(page).toHaveURL(/\/admin-portal\/users/);
    await expect(page.getByRole('heading', { name: 'Customers' })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBeTruthy();

    await page.getByText('Aarav Sharma').first().click();
    await expect(page).toHaveURL(/\/admin\/customers\/usr-customer-1/);
    await page.getByRole('tab', { name: /^unlocks/i }).click();
    await expect(page.getByText(/customer booking history/i)).toBeVisible();

    await page.getByRole('link', { name: 'Service providers' }).click();
    await expect(page).toHaveURL(/\/admin-portal\/providers/);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBeTruthy();
    await page.getByText('Meera Joshi').first().click();
    await expect(page).toHaveURL(/\/admin\/providers\/prv-1/);
    await page.getByRole('tab', { name: /wallet & transactions/i }).click();
    await expect(page.getByText(/provider payouts & raahi commission ledger/i)).toBeVisible();

    await page.getByRole('link', { name: 'Verifications' }).click();
    await expect(page).toHaveURL(/\/admin-portal\/verifications/);
    await page.getByText('Meera Joshi').first().click();
    await expect(page).toHaveURL(/\/admin\/verifications\//);
    await expect(page.getByText(/extracted summary/i)).toBeVisible();
    await page.getByRole('button', { name: /fullscreen preview/i }).click();
    await page.getByRole('button', { name: /close document workspace/i }).click();

    await page.getByRole('link', { name: 'Service listings' }).click();
    await expect(page).toHaveURL(/\/admin-portal\/listings/);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBeTruthy();
    await page.getByText('Rajma Chawal').first().click();
    await expect(page).toHaveURL(/\/admin\/listings\/lst-food-1/);
    await expect(page.getByText(/food details|ride details|property details/i)).toBeVisible();

    // 5. Bookings & Settlements, Operations & System pages + 1280px overflow checks
    await page.getByRole('link', { name: 'Bookings & Settlements' }).click();
    await expect(page).toHaveURL(/\/admin-portal\/bookings/);
    await expect(page.getByRole('heading', { name: 'Bookings & Settlements' })).toBeVisible();
    await page.getByRole('tab', { name: /settlements/i }).click();
    await page.getByRole('tab', { name: /connections/i }).click();
    await page.getByRole('tab', { name: /disputes/i }).click();
    await page.getByRole('tab', { name: /^bookings$/i }).click();
    await page.locator('table tbody tr a').first().click();
    await expect(page).toHaveURL(/\/admin\/unlocks\//);

    // Check key tables at 1280x800 as well as 1440x900 for zero horizontal overflow
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const [label, urlRe] of [
      ['Customers', /\/admin-portal\/users/],
      ['Service providers', /\/admin-portal\/providers/],
      ['Service listings', /\/admin-portal\/listings/],
      ['Bookings & Settlements', /\/admin-portal\/bookings/],
      ['Reviews & Ratings', /\/admin-portal\/reviews/],
      ['Transactions', /\/admin-portal\/transactions/],
      ['Wallets & Payouts', /\/admin-portal\/wallets/],
      ['Referrals & Rewards', /\/admin-portal\/referrals/],
      ['Reports & Moderation', /\/admin-portal\/reports/],
    ] as const) {
      await page.getByRole('link', { name: label }).click();
      await expect(page).toHaveURL(urlRe);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBeTruthy();
    }
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.getByRole('link', { name: 'Support & Disputes' }).click();
    await expect(page).toHaveURL(/\/admin-portal\/support/);
    await expect(page.getByRole('heading', { name: 'Support & Disputes' })).toBeVisible();
    await expect(page.getByRole('tab', { name: /^reply$/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /internal note/i })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBeTruthy();

    await page.getByRole('link', { name: 'Notifications' }).click();
    await expect(page).toHaveURL(/\/admin-portal\/notifications/);
    await expect(page.getByRole('tab', { name: /templates/i })).toBeVisible();
    await page.getByRole('tab', { name: /templates/i }).click();
    await expect(page.getByText(/automated system notifications/i)).toBeVisible();

    await page.getByRole('link', { name: 'Reports & Moderation' }).click();
    await expect(page).toHaveURL(/\/admin-portal\/reports/);
    await expect(page.getByRole('tab', { name: /review queue/i })).toBeVisible();
    await page.getByText('rep-1').first().click();
    await expect(page).toHaveURL(/\/admin\/reports\/rep-1/);
    await expect(page.getByText(/evidence viewer/i)).toBeVisible();

    await page.getByRole('link', { name: 'Roles & Permissions' }).click();
    await expect(page).toHaveURL(/\/admin-portal\/roles/);
    await expect(
      page.getByRole('heading', { name: /roles & permissions/i }),
    ).toBeVisible();
    await page.getByRole('tab', { name: /^roles/i }).click();
    await page.getByRole('tab', { name: /^permissions/i }).click();

    await page.getByRole('link', { name: 'Activity Logs' }).click();
    await expect(page).toHaveURL(/\/admin-portal\/audit-logs/);

    await page.getByRole('link', { name: 'Settings' }).click();
    await expect(page).toHaveURL(/\/admin-portal\/settings/);
    await expect(page.getByRole('heading', { name: /^settings$/i })).toBeVisible();
    await page.getByRole('button', { name: 'Commission management' }).click();
    await expect(page.getByRole('heading', { name: /commission management/i })).toBeVisible();

    // 6. Sign out (via confirmation dialog) and verify read-only Analyst RBAC restrictions
    await page.getByRole('button', { name: /super admin/i }).click();
    await page.getByRole('banner').getByRole('button', { name: /log out/i }).click();
    await expect(page.getByRole('heading', { name: /log out\?/i })).toBeVisible();
    await page.getByRole('button', { name: 'Log out', exact: true }).click();
    await expect(page).toHaveURL(/\/admin-portal\/login/);

    await page.getByLabel(/work email/i).fill('analyst@rahi.in');
    await page.getByLabel(/^password$/i).fill('RahiAnalyst@2026');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page).toHaveURL(/\/admin-portal\/dashboard/);
    await expect(page.getByRole('link', { name: 'Wallets & Payouts' })).toHaveCount(0);

    await page.goto('/admin-portal/wallets');
    await expect(page).toHaveURL(/\/admin-portal\/access-denied/);
    await expect(page.getByRole('heading', { name: /access denied/i })).toBeVisible();
  });

  test('Homepage discovery carousels and Ride Search Results -> Ride Details -> Checkout journey', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 393, height: 852 });

    // 1. Food homepage -> Explore by food source -> filtered Food results
    await page.goto('/app/food');
    await expect(page.getByRole('heading', { name: 'Explore by food source' })).toBeVisible();
    await page.getByRole('button', { name: 'Homemade Food', exact: true }).click();
    await expect(page).toHaveURL(/\/app\/search\?category=food/);
    await expect(page.getByText('Rajma Chawal').first()).toBeVisible();

    // 2. Stay homepage -> Find your kind of stay & Explore nearby cities -> filtered Stay results
    await page.goto('/app/stay');
    await expect(page.getByRole('heading', { name: 'Find your kind of stay' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Explore nearby cities' })).toBeVisible();
    await page.getByRole('button', { name: 'Ujjain', exact: true }).click();
    await expect(page).toHaveURL(/\/app\/search\?category=stay/);
    await expect(page.getByText(/avantika homestay|mahakal guest house/i).first()).toBeVisible();

    // 3. Ride homepage -> Popular destinations & Find Rides -> Available rides -> Details -> Back -> Checkout
    await page.goto('/app/ride');
    await expect(page.getByRole('heading', { name: 'Popular destinations' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Bhopal', exact: true })).toBeVisible();
    await page.getByLabel('Destination city or area').fill('Bhopal');
    await page.getByRole('button', { name: 'Find Rides', exact: true }).click();

    await expect(page).toHaveURL(/\/app\/search\?category=ride/);
    await expect(page.getByRole('heading', { name: 'Available rides' })).toBeVisible();
    await expect(page.getByText('Shared Rides & Routes')).toHaveCount(0);
    await expect(page.getByLabel('Selected ride search summary')).toContainText('Bhopal');

    // Edit search sheet works
    await page.getByRole('button', { name: 'Edit search' }).click();
    await expect(page.getByRole('heading', { name: 'Edit ride search' })).toBeVisible();
    await page.getByRole('button', { name: '2', exact: true }).click();
    await page.getByRole('button', { name: 'Update Search', exact: true }).click();
    await expect(page.getByLabel('Selected ride search summary')).toContainText('2 seats');

    // Open unbooked Ride Details ("Maruti Swift" Indore->Bhopal, ₹210 per seat), go back cleanly with preserved search criteria, then proceed to Checkout
    await page.getByRole('link', { name: /₹210 per seat/i }).first().click();
    await expect(page).toHaveURL(/\/app\/listings\/lst-ride-4/);
    await page.goBack();
    await expect(page).toHaveURL(/\/app\/search\?category=ride/);
    await expect(page.getByLabel('Selected ride search summary')).toContainText('Bhopal');

    await page.getByRole('link', { name: /₹210 per seat/i }).first().click();
    await page.getByRole('button', { name: 'Book Ride', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Continue with Raahi' })).toBeVisible();
    await page.getByLabel(/mobile number/i).fill('9826011223');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/app\/checkout\/lst-ride-4/);
  });

  test('Service details sticky bottom bar & Food separate Pickup/Delivery pricing lifecycle', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 393, height: 852 });

    // 1. Login as customer first cleanly
    await page.goto('/auth');
    await expect(page.getByLabel(/mobile number/i)).toBeVisible();
    await page.getByLabel(/mobile number/i).fill('9826011223');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/app/);

    // 2. Unbooked Stay lst-stay-1: NO Call/Chat buttons, shows Book Stay, protected contact
    await page.goto('/app/listings/lst-stay-1');
    await expect(page.getByRole('heading', { name: 'Protected Location & Contact' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Book Stay', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^call$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^chat$/i })).toHaveCount(0);

    // Book Stay -> verify View Booking replaces CTA (still no Call/Chat on details screen), Call/Chat exist in Tracking
    await page.getByRole('button', { name: 'Book Stay', exact: true }).click();
    await expect(page).toHaveURL(/\/app\/checkout\/lst-stay-1/);
    await page.getByRole('button', { name: /^Pay ₹/ }).click();
    await page.getByRole('button', { name: 'View your booking', exact: true }).click();
    await expect(page).toHaveURL(/\/app\/bookings\/bkg-/);

    await page.goto('/app/listings/lst-stay-1');
    await expect(page.getByRole('button', { name: 'View Booking', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^call$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^chat$/i })).toHaveCount(0);
    await page.getByRole('button', { name: 'View Booking', exact: true }).click();
    await expect(page).toHaveURL(/\/app\/bookings\/bkg-/);
    await expect(page.getByRole('button', { name: 'Call provider' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Chat with provider' })).toBeVisible();

    // 3. Unbooked Ride lst-ride-2: shows Book Ride, no Call/Chat
    await page.goto('/app/listings/lst-ride-2');
    await expect(page.getByRole('button', { name: 'Book Ride', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^call$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^chat$/i })).toHaveCount(0);

    // 4. Food listing card "From ₹120" & Food detail Pickup/Delivery switching -> Delivery Checkout -> Tracking
    await page.goto('/app/food');
    await expect(page.getByText('From ₹120').first()).toBeVisible();

    await page.goto('/app/listings/lst-food-2'); // Pickup only
    await expect(page.getByRole('radio', { name: /pickup/i })).toBeVisible();
    await expect(page.getByRole('radio', { name: /delivery/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Order Now', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^call$/i })).toHaveCount(0);

    await page.goto('/app/listings/lst-food-4'); // Delivery only
    await expect(page.getByRole('radio', { name: /delivery/i })).toBeVisible();
    await expect(page.getByRole('radio', { name: /pickup/i })).toHaveCount(0);

    await page.goto('/app/listings/lst-food-3'); // Both Pickup (₹65) & Delivery (₹85)
    await expect(page.getByRole('radio', { name: /pickup/i })).toContainText('₹65');
    await expect(page.getByRole('radio', { name: /delivery/i })).toContainText('₹85');
    await page.getByRole('radio', { name: /delivery/i }).click();
    await expect(page.getByRole('button', { name: 'Order Now', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Order Now', exact: true }).click();
    await expect(page).toHaveURL(/\/app\/checkout\/lst-food-3\?fulfillment=delivery/);
    await expect(page.getByRole('button', { name: 'Pay ₹85', exact: true })).toBeVisible();
    await page.getByLabel('Street / House / Landmark').fill('Flat 402, Saket Tower');
    await page.getByRole('button', { name: 'Pay ₹85', exact: true }).click();
    await page.getByRole('button', { name: 'Track your order', exact: true }).click();
    await expect(page).toHaveURL(/\/app\/bookings\/bkg-/);
    await expect(page.getByText(/delivery between/i)).toBeVisible();

    // 5. Provider Food Wizard separate Pickup/Delivery prices + single commission label + green net earnings
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9755099882');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/provider|\/app/);
    await page.goto('/provider/services/new/food');
    await page.getByRole('checkbox', { name: 'Delivery', exact: true }).click();
    await page.getByLabel(/pickup price per plate/i).fill('70');
    await page.getByLabel(/delivery price per plate/i).fill('90');
    await expect(page.getByText('Raahi commission: 10%')).toHaveCount(1);
    await expect(page.getByText("You'll receive ₹63")).toBeVisible();
    await expect(page.getByText("You'll receive ₹81")).toBeVisible();
  });

  test('Phase 1 Food Architecture: Individual C2C Home Cook & Multi-Menu Restaurant B2C journeys', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 393, height: 852 });
    const shotDir =
      'C:/Users/asus s/.gemini/antigravity/brain/f9044e0a-a8d3-4334-85d4-12f87ab20629/qa_evidence';

    // 1. Authenticate Provider Sunita (9755099882) who owns Annapurna Restaurant + Sunita Tiffin Service
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9755099882');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/provider|\/app/);

    // Verify Desktop Raahi Business Web Portal Add Food 2-column layout
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/business/food/add');
    await expect(page.getByRole('radio', { name: /Homemade Food/i })).toBeVisible();
    await expect(page.getByRole('radio', { name: /Food Business/i })).toBeVisible();
    await page.getByRole('radio', { name: /Food Business/i }).click();
    await expect(page.getByRole('heading', { name: 'Business Details', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Opening Hours', exact: true })).toBeVisible();
    await page.screenshot({ path: `${shotDir}/business_portal_food_add_desktop.png` });

    // Switch back to mobile viewport -> Dashboard -> Add Service -> Food -> Wizard Step 2
    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto('/provider/services/new');
    await page.getByRole('radio', { name: /food/i }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/provider\/services\/new\/food/);

    // Verify Homemade Food renders compact flat white layout, Once/Daily/Custom Days & dropdown stays inside frame
    await page.getByRole('radio', { name: /Homemade Food/i }).click();
    await expect(page.getByLabel(/what are you selling/i)).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Pickup', exact: true })).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Delivery', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Daily', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add Food Item', exact: true })).toHaveCount(0);

    // Verify earnings neutral placeholder before price, plus live commission calc & Food Business conditional forms
    await expect(page.getByText('Enter a price to calculate earnings')).toBeVisible();
    await page.getByLabel(/pickup price/i).fill('70');
    await expect(page.getByText("You'll receive ₹63")).toBeVisible();

    // Area dropdown opens cleanly inside mobile phone frame without clipping right edge
    await page.getByRole('combobox', { name: /area or locality/i }).click();
    const firstOpt = page.getByRole('option', { name: 'New Palasia, Indore' });
    await expect(firstOpt).toBeVisible();
    const optBox = await firstOpt.boundingBox();
    expect(optBox).not.toBeNull();
    expect(optBox!.x + optBox!.width).toBeLessThanOrEqual(393);
    await firstOpt.click();
    await page.screenshot({ path: `${shotDir}/wizard_food_homemade_step2.png` });

    // Select Food Business -> test Business Type conditional UI across Tiffin/Cloud Kitchen/Hotel/Restaurant
    await page.getByRole('radio', { name: /Food Business/i }).click();
    await expect(page.getByRole('radiogroup', { name: 'Food served' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: /business type/i })).toBeVisible();

    await page.getByRole('combobox', { name: /business type/i }).click();
    await page.getByRole('option', { name: 'Tiffin Service', exact: true }).click();
    await expect(page.getByText('Meal plans')).toBeVisible();
    await page.getByRole('checkbox', { name: 'Weekly', exact: true }).click();
    await expect(page.getByLabel(/weekly plan price/i)).toBeVisible();

    await page.getByRole('combobox', { name: /business type/i }).click();
    await page.getByRole('option', { name: 'Cloud Kitchen', exact: true }).click();
    await expect(page.getByLabel(/Packaging & dispatch note/i)).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Dine-in Available', exact: true })).toHaveCount(0);

    await page.getByRole('combobox', { name: /business type/i }).click();
    await page.getByRole('option', { name: 'Hotel Kitchen', exact: true }).click();
    await expect(page.getByRole('switch', { name: 'Dine-in Available', exact: true })).toBeVisible();
    await page.getByRole('switch', { name: 'Dine-in Available', exact: true }).click();
    await expect(page.getByText('Seating capacity')).toBeVisible();
    await page.getByRole('button', { name: 'Increase Seating capacity', exact: true }).click();

    await page.getByRole('combobox', { name: /business type/i }).click();
    await page.getByRole('option', { name: 'Restaurant', exact: true }).click();

    await page.getByLabel(/business name/i).fill('Indore Spice Kitchen');
    await page.getByLabel(/cuisine/i).fill('North Indian, Malwa');
    await page.getByLabel(/opening time/i).fill('8:30 AM');
    await page.getByLabel(/closing time/i).fill('10:30 PM');
    await page.getByRole('checkbox', { name: 'Enable Delivery', exact: true }).click();
    await page.screenshot({ path: `${shotDir}/wizard_food_restaurant_step2_empty.png` });

    // Add 3 menu items via Add Food Item full-height sheet
    const newDishes = [
      { name: 'Aloo Paratha', cat: 'Breakfast', pickup: '60', del: '80', qty: '15' },
      { name: 'Dal Tadka Combo', cat: 'Main Course', pickup: '110', del: '130', qty: '20' },
      { name: 'Gulab Jamun', cat: 'Desserts', pickup: '40', del: '55', qty: '25' },
    ];
    for (let idx = 0; idx < newDishes.length; idx++) {
      const dish = newDishes[idx]!;
      await page.getByRole('button', { name: 'Add Food Item', exact: true }).click();
      await page.getByLabel(/food name/i).fill(dish.name);
      await page.getByRole('combobox', { name: /menu category/i }).click();
      await page.getByRole('option', { name: dish.cat, exact: true }).click();
      await page.getByLabel(/available quantity/i).fill(dish.qty);
      await page.getByLabel(/pickup price \(₹\)/i).fill(dish.pickup);
      await page.getByLabel(/delivery price \(₹\)/i).fill(dish.del);
      if (idx === 0) {
        await expect(page.getByText("You'll receive ₹54")).toBeVisible();
        await expect(page.getByText("You'll receive ₹72")).toBeVisible();
        await page.screenshot({ path: `${shotDir}/wizard_food_menu_item_sheet.png` });
      }
      await page.getByRole('button', { name: 'Add Item', exact: true }).click();
    }

    await expect(page.getByRole('heading', { name: 'Your Menu (3)' })).toBeVisible();
    await page.screenshot({ path: `${shotDir}/wizard_food_restaurant_3_items.png` });

    // Step 3: Photos (Kitchen photos)
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.screenshot({ path: `${shotDir}/wizard_food_restaurant_step3_photos.png` });

    // Step 4: Review & Publish (Compact 5-Section Customer Preview)
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByText('Indore Spice Kitchen')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Menu items (3)' })).toBeVisible();
    await page.screenshot({ path: `${shotDir}/wizard_food_restaurant_step4_review.png` });

    await page.getByRole('button', { name: 'Publish Menu', exact: true }).click();
    await expect(page).toHaveURL(/\/provider\/services\/.+\/published/);
    await page.getByRole('button', { name: 'View My Services', exact: true }).click();
    await expect(page.getByText('Manage Kitchens & Menus')).toBeVisible();

    // Verify Kitchen Menu Manager shows multiple unique establishments cleanly
    await page.goto('/provider/menu');
    await expect(page.getByRole('button', { name: 'Indore Spice Kitchen' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Annapurna Restaurant' })).toBeVisible();
    await page.screenshot({ path: `${shotDir}/phase1_kitchen_menu_manager.png` });

    // 2. Switch to Customer -> verify published "Indore Spice Kitchen" & 3-item menu in Customer App!
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9826011223');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/app|\/provider/);

    await page.goto('/app/food');
    await expect(page.getByRole('heading', { name: 'Restaurants & Kitchens' })).toBeVisible();
    await page.getByText('Indore Spice Kitchen').first().click();
    await expect(page).toHaveURL(/\/app\/food\/kitchen\/est-food-/);

    await expect(page.getByRole('heading', { name: 'Indore Spice Kitchen' })).toBeVisible();
    await expect(page.getByText('Aloo Paratha')).toBeVisible();
    await expect(page.getByText('Dal Tadka Combo')).toBeVisible();
    await expect(page.getByText('Gulab Jamun')).toBeVisible();

    // Add multiple dishes to cart & verify persistence across reload + multi-item Checkout + Tracking
    await page.getByRole('radio', { name: /delivery/i }).click();
    await page.getByRole('button', { name: 'Add Aloo Paratha', exact: true }).click();
    await page.getByRole('button', { name: 'Add Dal Tadka Combo', exact: true }).click();
    await page.screenshot({ path: `${shotDir}/phase1_restaurant_storefront.png` });

    await page.reload();
    await expect(page.getByRole('button', { name: 'Checkout Cart', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Checkout Cart', exact: true }).click();
    await expect(page).toHaveURL(/\/app\/checkout\/cart/);
    await expect(page.getByText('2 dishes (2 items)')).toBeVisible();
    await page.screenshot({ path: `${shotDir}/phase1_multi_item_checkout.png` });
    await page.getByLabel('Street / House / Landmark').fill('Flat 19, Vijay Nagar');
    await page.getByRole('button', { name: 'Pay ₹210', exact: true }).click();
    await page.getByRole('button', { name: 'Track your order', exact: true }).click();
    await expect(page).toHaveURL(/\/app\/bookings\/bkg-/);
    await page.screenshot({ path: `${shotDir}/phase1_multi_item_booking_tracking.png` });
  });

  test('Raahi Business dynamic category themes + Phase 2 Stay Hotel 4-step wizard & multi-room booking', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const shotDir =
      'C:/Users/asus s/.gemini/antigravity/brain/f9044e0a-a8d3-4334-85d4-12f87ab20629/qa_evidence';

    // 1. Single-category Ride provider (Rohan: 9893077881) auto-opens Purple Ride Business Portal
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9893077881');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/provider|\/app/);

    await page.goto('/business');
    await expect(page.locator('[data-business-theme="ride"]')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ride Management' })).toBeVisible();
    await expect(page.getByText('Registered Vehicles')).toBeVisible();
    await page.screenshot({ path: `${shotDir}/business_portal_ride_auto.png` });

    // 2.5 Check Ride Personal Ride vs Taxi Service conditional wizard on mobile + screenshot
    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto('/provider/services/new/ride');
    await expect(page.getByRole('radio', { name: /Personal Ride/i })).toBeVisible();
    await expect(page.getByRole('radio', { name: /Taxi Service/i })).toBeVisible();
    await page.getByRole('radio', { name: /Taxi Service/i }).click();
    await expect(page.getByLabel('Business or driver name')).toBeVisible();
    await expect(page.getByRole('checkbox', { name: /Local Trips/i })).toBeVisible();
    await expect(page.getByLabel(/Local rate per kilometre/i)).toBeVisible();
    await page.screenshot({ path: `${shotDir}/wizard_ride_taxi_step2.png` });

    // Re-auth as Multi-category provider Sunita (Food + Stay: 9755099882) for Stay Hotel verification
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9755099882');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/provider|\/app/);

    await page.goto('/business');
    await expect(page.getByRole('tab', { name: 'Food', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Stay', exact: true })).toBeVisible();
    await page.getByRole('tab', { name: 'Stay', exact: true }).click();
    await expect(page.locator('[data-business-theme="stay"]')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Stay Management' })).toBeVisible();
    await page.screenshot({ path: `${shotDir}/business_portal_stay_desktop.png` });

    // 3. Mobile Provider Stay Wizard -> Hotel multi-room type creation & publication
    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto('/provider/services/new');
    await page.getByRole('radio', { name: /stay/i }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/provider\/services\/new\/stay/);

    await page.getByRole('radio', { name: 'Hotel', exact: true }).click();
    await page.getByLabel('Hotel name').fill('Indore Residency Hotel');

    // Add 2 room types via nested StayRoomTypeSheet (verify mobile single-column layout & no overflow)
    await page.getByRole('button', { name: 'Add Room Type', exact: true }).click();
    await expect(page.getByText('Rooms of this type')).toBeVisible();
    await expect(page.getByText('Guests per room')).toBeVisible();
    await expect(page.getByText('Beds per room')).toBeVisible();
    const sheetOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(sheetOverflow).toBe(false);
    await page.screenshot({ path: `${shotDir}/wizard_stay_room_sheet_mobile.png` });
    await page.getByLabel('Room name').fill('Standard Twin Room');
    await page.getByLabel('Price per room / night (₹)').fill('1600');
    await expect(page.getByText("You'll receive ₹")).toBeVisible();
    await page.getByRole('button', { name: 'Save Room Type', exact: true }).click();

    await page.getByRole('button', { name: 'Add Room Type', exact: true }).click();
    await page.getByLabel('Room name').fill('Royal King Suite');
    await page.getByRole('button', { name: /increase rooms of this type/i }).click();
    await page.getByRole('button', { name: 'Paid add-on', exact: true }).click();
    await expect(page.getByLabel(/breakfast price per guest/i)).toBeVisible();
    await page.getByLabel('Price per room / night (₹)').fill('2800');
    await page.getByRole('button', { name: 'Save Room Type', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Your Rooms (2)' })).toBeVisible();
    await page.screenshot({ path: `${shotDir}/wizard_stay_hotel_step2.png` });

    // Step 3: Photos + Per-room Pricing Summary
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByRole('heading', { name: /Room Type Pricing/i })).toBeVisible();

    // Step 4: Combined Review & Publish Property
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByText('Indore Residency Hotel')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Room Types \(2 room types\)/i })).toBeVisible();
    await page.screenshot({ path: `${shotDir}/wizard_stay_hotel_step4.png` });

    await page.getByRole('button', { name: 'Publish Property', exact: true }).click();
    await expect(page).toHaveURL(/\/provider\/services\/.+\/published/);

    // 4. Customer opens Stay -> Indore Residency Hotel property -> Reserves Royal King Suite
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9826011223');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/app|\/provider/);

    await page.goto('/app/stay');
    await expect(page.getByRole('heading', { name: 'Hotels & Multi-Room Properties' })).toBeVisible();
    await page.getByText('Indore Residency Hotel').first().click();
    await expect(page).toHaveURL(/\/app\/stay\/property\/stp-stay-/);
    await expect(page.getByText('Standard Twin Room')).toBeVisible();
    await expect(page.getByText('Royal King Suite')).toBeVisible();
    await page.screenshot({ path: `${shotDir}/phase2_stay_property_storefront.png` });

    await page.getByRole('button', { name: 'Reserve Room', exact: true }).first().click();
    await expect(page).toHaveURL(/\/app\/checkout\/lst-/);
    await page.getByRole('button', { name: /^Pay ₹/ }).click();
    await page.getByRole('button', { name: 'View your booking', exact: true }).click();
    await expect(page).toHaveURL(/\/app\/bookings\/bkg-/);
  });

  test('Ride Personal vs Taxi Service conditional wizard, customer Taxi Request -> Quote -> Payment & Provider Dispatch', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const shotDir =
      'C:/Users/asus s/.gemini/antigravity/brain/f9044e0a-a8d3-4334-85d4-12f87ab20629/qa_evidence';

    // 1. Login as Ride Provider Rohan (9893077881)
    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9893077881');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/provider|\/app/);

    // 2. Verify Business Portal Ride Theme + Add Service /business/ride/add & /business/stay/add
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/business');
    await expect(page.locator('[data-business-theme="ride"]')).toBeVisible();
    await page.goto('/business/ride/add');
    await expect(page.getByRole('radio', { name: /Personal Ride/i })).toBeVisible();
    await expect(page.getByRole('radio', { name: /Taxi Service/i })).toBeVisible();

    // 3. Mobile Ride Wizard: verify Personal Ride vs Taxi Service conditional UI
    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto('/provider/services/new/ride');
    await page.getByRole('radio', { name: /Personal Ride/i }).click();
    await expect(page.getByRole('combobox', { name: 'From', exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'To', exact: true })).toBeVisible();

    await page.getByRole('radio', { name: /Taxi Service/i }).click();
    await expect(page.getByRole('combobox', { name: 'From', exact: true })).toHaveCount(0);
    await expect(page.getByText('Trip Types')).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Service city', exact: true })).toBeVisible();
    await page.screenshot({ path: `${shotDir}/wizard_ride_taxi_step2_qa.png` });

    // 4. Customer opens Ride discovery -> sees Taxis for Hire -> Request Ride -> Receive Quote -> Confirm & Pay
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9826011223');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/app|\/provider/);

    await page.goto('/app/ride');
    await expect(page.getByText('Taxis for Hire')).toBeVisible();
    await page.getByRole('button', { name: 'View Details', exact: true }).first().click();
    await expect(page.getByText(/Trip types & fares/i)).toBeVisible();
    await page.getByRole('button', { name: 'Request Ride', exact: true }).click();
    await expect(page.getByLabel('Pickup location')).toBeVisible();
    await page.getByLabel('Pickup location').fill('Vijay Nagar Square, Indore');
    await page.getByLabel('Destination').fill('Indore Airport');
    await page.getByRole('button', { name: 'Send Trip Request', exact: true }).click();
    await expect(page.getByText(/Request Sent to/i)).toBeVisible();
    await page.getByRole('button', { name: 'Simulate Provider Quote Received', exact: true }).click();
    await expect(page.getByText('Quotation Ready')).toBeVisible();
    await page.getByRole('button', { name: /^Confirm & Pay ₹/ }).click();
    await expect(page.getByText('Taxi Booking Confirmed')).toBeVisible();
    await page.screenshot({ path: `${shotDir}/customer_taxi_booking_confirmed.png` });
  });

  test('Typography (Plus Jakarta Sans mobile / Inter business), Homepages visual check, & Full Business Web + Mobile Ops', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const shotDir =
      'C:/Users/asus s/.gemini/antigravity/brain/f9044e0a-a8d3-4334-85d4-12f87ab20629/qa_evidence';

    // 1. Mobile Typography & Language Dynamic Font Check (Plus Jakarta Sans on EN -> Noto Sans Devanagari on HI)
    await page.setViewportSize({ width: 393, height: 852 });
    await page.goto('/app/food');
    await expect(page.getByText('Explore by food source')).toBeVisible();
    const mobileFont = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    expect(mobileFont).toContain('Plus Jakarta Sans');
    await page.screenshot({ path: `${shotDir}/customer_food_homepage_updated.png` });

    // Check Ride and Stay Homepages too (no broken images, no horizontal overflow)
    await page.goto('/app/ride');
    await expect(page.getByText('Taxis for Hire')).toBeVisible();
    await page.screenshot({ path: `${shotDir}/customer_ride_homepage_updated.png` });

    await page.goto('/app/stay');
    await expect(page.getByText('Hotels & Multi-Room Properties')).toBeVisible();
    await expect(page.getByText('Palasia Comfort Residency')).toBeVisible();
    await page.screenshot({ path: `${shotDir}/customer_stay_homepage_updated.png` });

    const brokenImages = await page.evaluate(() =>
      Array.from(document.querySelectorAll('img')).filter((img) => img.complete && img.naturalWidth === 0).length,
    );
    expect(brokenImages).toBe(0);

    // 2. Language page: check compact 2-col grid and Hindi Noto Sans Devanagari switch
    await page.goto('/language');
    await page.getByRole('radio', { name: /हिन्दी/i }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    const hindiFont = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    expect(hindiFont).toContain('Noto Sans Devanagari');
    // Switch back to English cleanly
    await page.getByRole('radio', { name: /English/i }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    // 3. Login as Multi-Category Provider (Meera: 9826011220) to verify Web Business Portal (Inter) & Mobile Provider Ops
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9826011220');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Digit 1').fill('123456');
    await page.getByRole('button', { name: 'Verify & Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/provider|\/app/);

    // Verify clean restored mobile Provider Dashboard (NO hotel room grid / fleet tables on homepage)
    await page.goto('/provider');
    await expect(page.getByText('Hotel Room Status Grid')).toHaveCount(0);
    await expect(page.getByText('My Services')).toBeVisible();
    await page.screenshot({ path: `${shotDir}/provider_dashboard_restored.png` });

    // Verify fixed My Services screen (heading 'My Services', All first, Food/Ride/Stay tabs, NO Dev Preview, NO unlocks, category-specific management)
    await page.goto('/provider/services');
    await expect(page.getByRole('heading', { name: 'My Services' })).toBeVisible();
    await expect(page.getByText('Dev Preview')).toHaveCount(0);
    await expect(page.getByText(/unlocks/i)).toHaveCount(0);
    await page.getByRole('tab', { name: 'Food', exact: true }).click();
    await expect(page.getByText('Manage Kitchens & Menus')).toBeVisible();
    await page.getByRole('tab', { name: 'Ride', exact: true }).click();
    await expect(page.getByText(/Manage Vehicles|Manage Rides/)).toBeVisible();
    await page.getByRole('tab', { name: 'Stay', exact: true }).click();
    await expect(page.getByText('Manage Rooms')).toBeVisible();
    await expect(page.getByText('Manage Kitchens & Menus')).toHaveCount(0);
    await page.getByRole('link', { name: 'Manage', exact: true }).first().click();
    await expect(page).toHaveURL(/\/provider\/services\/lst-/);
    await expect(page.getByRole('heading', { name: 'Manage Service' })).toBeVisible();
    await expect(page.getByText(/Hotel Room Status Grid|Simplified Availability Calendar/)).toBeVisible();
    await page.screenshot({ path: `${shotDir}/provider_manage_hotel_room_grid.png` });

    await page.goto('/provider/services');
    await page.getByRole('tab', { name: 'All', exact: true }).click();
    await expect(page.getByText('Manage Kitchens & Menus')).toHaveCount(0);
    await expect(page.getByText('Manage Rooms')).toHaveCount(0);
    await page.screenshot({ path: `${shotDir}/provider_my_services_fixed.png` });

    // 4. Web Business Portal (Desktop 1280x800, Inter font, Food / Stay / Ride workspaces & Financial Ledger)
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/business');
    await expect(page.locator('.business-portal-root')).toBeVisible();
    const bizFont = await page.evaluate(() => {
      const root = document.querySelector('.business-portal-root');
      return root ? getComputedStyle(root).fontFamily : '';
    });
    expect(bizFont).toContain('Inter');

    // Food Workspace
    await page.getByRole('tab', { name: 'Food', exact: true }).click();
    await expect(page.getByText("Today's Orders")).toBeVisible();
    await page.getByRole('link', { name: 'Menu & Categories', exact: true }).click();
    await expect(page.getByText('Food Dishes & Live Stock')).toBeVisible();
    await page.getByRole('button', { name: 'Sold Out', exact: true }).first().click();

    // Food Earnings & Formula check
    await page.getByRole('link', { name: 'Earnings', exact: true }).click();
    await expect(page.getByText(/Customer pays ₹1,000/i)).toBeVisible();
    await page.getByRole('button', { name: 'monthly', exact: true }).click();
    await page.screenshot({ path: `${shotDir}/business_portal_earnings.png` });

    // Stay Workspace: Room Grid, Conflict Check, Calendar, and Single-Room Homestay
    await page.getByRole('tab', { name: 'Stay', exact: true }).click();
    await expect(page.getByText('Hotel Room Status Grid')).toBeVisible();
    await page.screenshot({ path: `${shotDir}/business_portal_stay_room_grid.png` });
    // Tap Maintenance Room 204 and confirm conflict guard blocks assigning while under maintenance
    await page.getByRole('button', { name: /Room 204/i }).click();
    await page.getByPlaceholder('Guest full name').fill('Test Guest');
    await page.getByRole('button', { name: /Reserve Room 204/i }).click();
    await expect(page.getByText(/Room 204 is currently marked maintenance/i)).toBeVisible();
    await page.getByRole('button', { name: 'Close room modal', exact: true }).click();

    // Switch to Single-Room Home Stay option and verify simplified calendar renders cleanly
    await page.getByLabel('Select stay property').selectOption('homestay-single');
    await expect(page.getByText('Simplified Availability Calendar')).toBeVisible();
    await page.getByLabel('Select stay property').selectOption('all');
    await page.getByRole('link', { name: 'Availability Calendar', exact: true }).click();
    await expect(page.getByText('7-Day Reservation Timeline')).toBeVisible();

    // Ride Workspace: Vehicles, Drivers & Trip Dispatch
    await page.getByRole('tab', { name: 'Ride', exact: true }).click();
    await page.getByRole('link', { name: 'Vehicles', exact: true }).click();
    await expect(page.getByText(/Fleet Vehicles/i)).toBeVisible();
    await page.getByRole('link', { name: 'Drivers', exact: true }).click();
    await expect(page.getByText(/Drivers & Assignments/i)).toBeVisible();
    await page.screenshot({ path: `${shotDir}/business_portal_ride_drivers.png` });
  });
});
