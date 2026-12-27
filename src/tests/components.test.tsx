import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '@/app/providers/AppProviders';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { AuthPage } from '@/features/auth/AuthPage';
import { LanguageSelectionPage } from '@/features/onboarding/LanguageSelectionPage';
import { RaahiAIAssistantButton } from '@/components/navigation/RaahiAIAssistantButton';

function renderWithProviders(ui: React.ReactNode) {
  return render(
    <AppProviders>
      <MemoryRouter>{ui}</MemoryRouter>
    </AppProviders>,
  );
}

describe('UI Components & Auth Flows', () => {
  it('renders BrandLogo variants cleanly with SVG vector mark', () => {
    render(
      <div>
        <BrandLogo variant="full" tone="light" showTagline />
        <BrandLogo variant="horizontal" showTagline />
        <BrandLogo variant="icon-only" />
      </div>,
    );
    expect(screen.getByRole('img', { name: 'Raahi — Share. Connect. Care.' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Raahi' })).toBeInTheDocument();
    expect(screen.getAllByText('Raahi').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Share. Connect. Care.').length).toBeGreaterThanOrEqual(2);
  });

  it('supports passwordless Mobile and Email OTP tabs and handles invalid OTP state cleanly', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AuthPage />);

    // Both Mobile and Email passwordless tabs visible; no Password fields
    expect(screen.getByRole('tab', { name: 'Mobile' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Email' })).toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();

    // Switch to Email and request OTP
    await user.click(screen.getByRole('tab', { name: 'Email' }));
    const emailInput = screen.getByLabelText(/email address/i);
    await user.type(emailInput, 'partner@rahi.in');
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByText(/pa•+@rahi\.in/i)).toBeInTheDocument();

    // Invalid OTP displays error alert
    const digit1 = await screen.findByLabelText('Digit 1');
    await user.type(digit1, '999999');
    await user.click(screen.getByRole('button', { name: 'Verify & Continue' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/incorrect verification code/i);

    // Expired OTP (000000) displays expiration error alert
    await user.clear(digit1);
    await user.type(digit1, '000000');
    await user.click(screen.getByRole('button', { name: 'Verify & Continue' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/expired/i);
  });

  it('switches language preview between English and Hindi', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LanguageSelectionPage />);

    const hindiRadio = screen.getByRole('radio', { name: /हिन्दी/i });
    await user.click(hindiRadio);
    expect(await screen.findByRole('heading', { name: /अपनी भाषा चुनें/i })).toBeInTheDocument();
  });

  it('renders RaahiAIAssistantButton with accessible click handler and no persistent hover tooltip', async () => {
    const user = userEvent.setup();
    let clicked = 0;
    renderWithProviders(
      <RaahiAIAssistantButton
        showWelcomeToast={false}
        onClick={() => {
          clicked += 1;
        }}
      />,
    );

    const btn = screen.getByRole('button', { name: 'Open Raahi AI Assistant' });
    expect(btn).toBeInTheDocument();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    await user.hover(btn);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    await user.unhover(btn);
    await user.click(btn);
    expect(clicked).toBe(1);
  });
});
