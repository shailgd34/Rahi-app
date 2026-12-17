import { expect, test } from '@playwright/test';

test.describe('Rahi End-to-End Marketplace Flows', () => {
  test('Customer onboarding, discovery, ₹9 contact unlock, and messaging flow', async ({ page, isMobile }) => {
    await page.goto('/onboarding');
    // Onboarding 3 slides
    await expect(page.getByRole('heading', { name: /hungry\? find homemade food nearby/i })).toBeVisible();
    await page.getByRole('button', { name: /next/i }).click();
    await expect(page.getByRole('heading', { name: /going somewhere\? find a ride nearby/i })).toBeVisible();
    await page.getByRole('button', { name: /next/i }).click();
    await expect(page.getByRole('heading', { name: /need a place\? find stays nearby/i })).toBeVisible();
    await page.getByRole('button', { name: /continue/i }).click();

    // Role Choice screen after onboarding (/role-choice)
    await expect(page).toHaveURL(/\/role-choice/);
    await expect(page.getByRole('button', { name: /become a service provider/i })).toBeVisible();
    await page.getByRole('button', { name: /get started/i }).click();

    // Language Selection after role choice
    await expect(page).toHaveURL(/\/language/);
    await expect(page.getByRole('heading', { name: /choose your language/i })).toBeVisible();
    await page.getByRole('button', { name: /continue/i }).click();

    // Sign in with mobile OTP
    await expect(page).toHaveURL(/\/auth/);
    await page.getByLabel(/mobile number/i).fill('9826011223');
    await page.getByRole('button', { name: /send 6-digit otp/i }).click();
    await expect(page.getByRole('heading', { name: /enter verification code/i })).toBeVisible();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();

    // Category intent selection (/setup) -> redirects directly to Stay search results
    await expect(page).toHaveURL(/\/setup/);
    await expect(page.getByRole('heading', { name: /what are you looking for/i })).toBeVisible();
    await page.getByRole('button', { name: /stay/i }).click();
    await expect(page).toHaveURL(/\/app\/stay/);

    // Verify full-bleed campaign banner, bottom service pill switching, and side drawer on mobile
    await expect(page.getByText(/find your home away from home/i)).toBeVisible();
    if (isMobile) {
      await page.getByRole('tab', { name: /food/i }).click();
      await expect(page).toHaveURL(/\/app\/food/);
      await expect(page.getByText(/ghar ka khana, closer to home/i)).toBeVisible();
      await page.getByRole('button', { name: /open menu/i }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.getByRole('button', { name: /close menu/i }).click();
    }

    // Open locked Stay listing and verify General Sans body + Manrope heading font, no horizontal overflow, carousel & 44px nav icons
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

    await expect(page.getByRole('button', { name: /unlock contact · ₹9/i })).toBeVisible();
    await page.getByRole('button', { name: /unlock contact · ₹9/i }).click();
    await expect(page).toHaveURL(/\/app\/checkout\/lst-stay-1/);
    await expect(page.getByRole('heading', { name: 'Payment', exact: true })).toBeVisible();
    await page.getByRole('button', { name: /pay ₹9/i }).click();
    await expect(page.getByRole('heading', { name: /payment successful/i })).toBeVisible();
    await expect(page.getByText(/you will be redirected in/i)).toBeVisible();
    await page.getByRole('button', { name: /view contact details/i }).click();
    await expect(page).toHaveURL(/\/app\/listings\/lst-stay-1/);
    await expect(page.getByRole('heading', { name: 'Contact Details' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Owner' })).toBeVisible();
    await page.getByRole('button', { name: 'Give Review' }).click();
    await page.getByPlaceholder('Share your experience...').fill('Clean room and helpful host.');
    await page.getByRole('button', { name: 'Submit Review' }).click();
    await expect(page.getByRole('heading', { name: 'Review submitted successfully' })).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(page.getByRole('button', { name: 'Call', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Chat', exact: true }).click();

    await expect(page).toHaveURL(/\/app\/messages/);
  });

  test('Provider role switching and Admin console moderation', async ({ page }) => {
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9826044556');
    await page.getByRole('button', { name: /send 6-digit otp/i }).click();
    await expect(page.getByRole('heading', { name: /enter verification code/i })).toBeVisible();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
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

    // Customer login
    await page.goto('/auth');
    await page.getByLabel(/mobile number/i).fill('9826011223');
    await page.getByRole('button', { name: /send 6-digit otp/i }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/setup/);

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
    await expect(page.getByText('Puri Sabji is available in Vijay Nagar.')).toBeVisible();
    await page.getByRole('tab', { name: 'Travel', exact: true }).click();
    await expect(page.getByText('Indore to Bhopal · 3 seats left.')).toBeVisible();
    await page.getByRole('tab', { name: 'Stay', exact: true }).click();
    await expect(page.getByText('You can now contact the owner of 1BHK Flat.')).toBeVisible();
    await page.getByRole('tab', { name: 'All', exact: true }).click();
    await page.getByRole('button', { name: 'Mark all as read' }).click();
    await expect(page.getByRole('button', { name: 'Mark all as read' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Notification settings' }).click();
    await expect(page).toHaveURL(/\/app\/notifications\/settings/);
    await expect(page.getByRole('heading', { name: 'Notification Settings' })).toBeVisible();

    // 4. Account, Premium WalletCard & Connected Account Subpages
    await page.goto('/app/profile');
    await expect(page.getByRole('heading', { name: 'Account' })).toBeVisible();
    await expect(page.getByText('Rahi Wallet')).toBeVisible();
    await expect(page.getByText('Available balance')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await page.goto('/app/wallet');
    await expect(page.getByRole('heading', { name: 'Wallet' })).toBeVisible();
    await page.goto('/app/account/contacts');
    await expect(page.getByRole('heading', { name: 'Contact History' })).toBeVisible();
    await page.goto('/app/account/addresses');
    await expect(page.getByRole('heading', { name: 'Saved Addresses' })).toBeVisible();
    await page.goto('/app/account/privacy');
    await expect(page.getByRole('heading', { name: 'Privacy & Security' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Your privacy matters' })).toBeVisible();
    await expect(page.getByText(/developer & network simulator/i)).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Contact Privacy' })).toBeVisible();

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
    await expect(page.getByText('Electric Auto')).toBeVisible();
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
    await page.setViewportSize({ width: 393, height: 852 });

    // 1. New Provider sign up via Role Choice -> Auth -> direct redirect to minimal First-Time Dashboard
    await page.goto('/role-choice');
    await page.getByRole('button', { name: /become a service provider/i }).click();
    if (page.url().includes('/language')) {
      await page.getByRole('button', { name: /continue/i }).click();
    }
    await page.getByLabel(/mobile number/i).fill('9826099111');
    await page.getByRole('button', { name: /send 6-digit otp/i }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/provider$/);
    await expect(page.getByLabel(/change service location/i)).toBeVisible();
    await expect(page.getByRole('heading', { name: /namaste, rahi/i })).toBeVisible();
    await expect(page.getByText('Complete your profile')).toBeVisible();
    await page.getByRole('button', { name: /complete your profile/i }).click();
    await expect(page.getByText('Mobile or email verification')).toBeVisible();
    await page.getByRole('button', { name: 'Close sheet' }).click();
    await expect(page.getByRole('heading', { name: 'No services added' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Sell your homemade food.' })).toBeVisible();
    await expect(page.getByLabel(/rahi wallet balance/i)).toBeVisible();

    // 2. Open Food creation flow and test conversational AI Service Assistant (Hindi + Food "Poha" -> "30 rupaye" -> "20 plate")
    await page.getByRole('link', { name: /add service/i }).first().click();
    await expect(page).toHaveURL(/\/provider\/services\/new\/food/);
    await page.getByRole('button', { name: /add with ai/i }).first().click();
    await expect(page.getByRole('heading', { name: 'Rahi Assistant' })).toBeVisible();
    await page.getByRole('button', { name: 'Switch assistant language' }).click();
    await page.getByPlaceholder(/ya yahan likhein|or type your reply/i).fill('Poha');
    await page.getByRole('button', { name: 'Send reply' }).click();
    await expect(page.getByText(/ek plate ki keemat kitni hai/i)).toBeVisible();
    await page.getByPlaceholder(/ya yahan likhein|or type your reply/i).fill('30 rupaye');
    await page.getByRole('button', { name: 'Send reply' }).click();
    await expect(page.getByText(/kitni plate available hain/i)).toBeVisible();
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
    await page.getByRole('button', { name: /send 6-digit otp/i }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/provider$/);
    await expect(page.getByRole('heading', { name: /namaste, meera/i })).toBeVisible();
    await expect(page.getByText('Complete your profile')).toHaveCount(0);
    await expect(page.getByText('Total Views')).toBeVisible();
    await expect(page.getByText('Contact Unlocks')).toBeVisible();
    await expect(page.getByText('Saved Services')).toBeVisible();
    await expect(page.getByText('Active Services')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'My Services' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ratings & Reviews' })).toBeVisible();
    await expect(page.getByText('Puri Sabji')).toBeVisible();
    await expect(page.getByLabel('Provider navigation')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // Provider Verification screen & strict camera-only UI check
    await page.goto('/provider/verification');
    await expect(page.getByRole('heading', { name: 'Provider Verification' })).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(0);

    // Step 1 of 4 — Choose Service (Full-Width Landscape Image Cards: Food, Ride, Stay)
    await page.goto('/provider/services/new');
    await expect(page.getByRole('heading', { name: 'Add Service' })).toBeVisible();
    await expect(page.getByText('Step 1 of 4')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'What service are you offering?' })).toBeVisible();
    await expect(page.getByText('₹50 · 30 days')).toBeVisible();
    await page.getByRole('radio', { name: /food/i }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();

    // Step 2 of 4 -> Step 3 of 4 -> Step 4 of 4
    await expect(page).toHaveURL(/\/provider\/services\/new\/food/);
    await expect(page.getByText('Step 2 of 4')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Tell us about your food' })).toBeVisible();
    await page.getByLabel(/what are you selling/i).fill('Kanda Poha Plate');
    await page.getByLabel(/price per plate/i).fill('40');
    await page.getByRole('button', { name: /availability & other details/i }).click();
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
    await expect(page.getByText('₹50').first()).toBeVisible();
    await page.getByRole('button', { name: /pay ₹50 & publish/i }).click();
    await expect(page).toHaveURL(/\/provider\/checkout\//);
    await page.getByRole('button', { name: 'Pay ₹50' }).click();
    await expect(page.getByRole('heading', { name: 'Service is live!' })).toBeVisible();
    await expect(page.getByText(/your service is now visible to customers on rahi/i)).toBeVisible();
    await page.getByRole('button', { name: 'View Service' }).click();

    // Manage Service, Quick Availability Sheet & Performance
    await expect(page.getByRole('heading', { name: 'Manage Service' })).toBeVisible();
    await page.getByRole('button', { name: /availability/i }).click();
    await expect(page.getByRole('heading', { name: 'Update Availability' })).toBeVisible();
    await page.getByRole('button', { name: 'Save Availability' }).click();
    await expect(page.getByRole('heading', { name: 'Manage Service' })).toBeVisible();

    await page.getByRole('link', { name: 'Performance' }).click();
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
    await expect(page.getByText('Provider Mode')).toBeVisible();
    await expect(page.getByText('Switch to customer')).toBeVisible();
    await expect(page.getByText('View profile')).toBeVisible();
    await page.getByRole('button', { name: 'Close menu' }).click();

    await page.goto('/provider/account');
    await page.getByRole('switch', { name: 'Provider Mode' }).click();
    await expect(page).toHaveURL(/\/app$/);

    // 4. Verify blank -> services-added dashboard transition for a brand-new user adding a service
    await page.goto('/role-choice');
    await page.getByRole('button', { name: /become a service provider/i }).click();
    if (page.url().includes('/language')) {
      await page.getByRole('button', { name: /continue/i }).click();
    }
    await page.getByLabel(/mobile number/i).fill('9826099222');
    await page.getByRole('button', { name: /send 6-digit otp/i }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page).toHaveURL(/\/provider$/);
    await expect(page.getByRole('heading', { name: 'No services added' })).toBeVisible();

    await page.goto('/provider/services/new/food');
    await page.getByLabel(/what are you selling/i).fill('Dal Makhani Plate');
    await page.getByLabel(/price per plate/i).fill('120');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Add photos' })).toBeVisible();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Review & Publish' })).toBeVisible();
    await page.getByRole('button', { name: /pay ₹50 & publish/i }).click();
    await expect(page).toHaveURL(/\/provider\/checkout\//);
    await page.getByRole('button', { name: 'Pay ₹50' }).click();
    await expect(page.getByRole('heading', { name: 'Service is live!' })).toBeVisible();
    await page.getByRole('button', { name: 'Back to Home' }).click();
    await expect(page).toHaveURL(/\/provider$/);
    await expect(page.getByRole('heading', { name: 'My Services' })).toBeVisible();
    await expect(page.getByText('Active Services')).toBeVisible();
    await expect(page.getByText('Dal Makhani Plate')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ratings & Reviews' })).toBeVisible();
  });
});
