import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '@/app/providers/AppProviders';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { AuthPage } from '@/features/auth/AuthPage';
import { LanguageSelectionPage } from '@/features/onboarding/LanguageSelectionPage';

function renderWithProviders(ui: React.ReactNode) {
  return render(
    <AppProviders>
      <MemoryRouter>{ui}</MemoryRouter>
    </AppProviders>,
  );
}

describe('UI Components & Auth Flows', () => {
  it('renders BrandLogo variants with official logo assets cleanly', () => {
    render(
      <div>
        <BrandLogo variant="full" tone="light" />
        <BrandLogo variant="horizontal" showTagline />
        <BrandLogo variant="icon-only" />
      </div>,
    );
    expect(screen.getByAltText('Rahi — A Helping Hand')).toHaveAttribute(
      'src',
      '/logo/rahi-logo-light.png',
    );
    expect(screen.getByAltText('Rahi')).toHaveAttribute('src', '/logo/rahi-icon.png');
    expect(screen.getByText('Rahi')).toBeInTheDocument();
    expect(screen.getByText('A Helping Hand')).toBeInTheDocument();
  });

  it('validates invalid and expired OTP states in AuthPage', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AuthPage />);

    const phoneInput = screen.getByLabelText(/mobile number/i);
    await user.type(phoneInput, '9826011223');
    await user.click(screen.getByRole('button', { name: /send 6-digit otp/i }));

    // Enter invalid OTP
    const digit1 = await screen.findByLabelText('Digit 1');
    await user.type(digit1, '999999');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/didn't match/i);

    // Enter expired demo OTP (000000)
    await user.clear(digit1);
    await user.type(digit1, '000000');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/expired/i);
  });

  it('switches language preview between English and Hindi', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LanguageSelectionPage />);

    const hindiRadio = screen.getByRole('radio', { name: /हिन्दी/i });
    await user.click(hindiRadio);
    expect(await screen.findByRole('heading', { name: /अपनी भाषा चुनें/i })).toBeInTheDocument();
  });
});
