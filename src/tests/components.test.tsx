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
    expect(screen.getByRole('img', { name: 'Raahi — Har Kadam, Aapke Saath.' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Raahi' })).toBeInTheDocument();
    expect(screen.getAllByText('Raahi').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Har Kadam, Aapke Saath.').length).toBeGreaterThanOrEqual(2);
  });

  it('allows frictionless mobile OTP login without blocking validation errors', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AuthPage />);

    const phoneInput = screen.getByLabelText(/mobile number/i);
    await user.type(phoneInput, '12345');
    await user.click(screen.getByRole('button', { name: /send 6-digit otp/i }));

    // Enter any partial/arbitrary OTP without validation blocking submission
    const digit1 = await screen.findByLabelText('Digit 1');
    await user.type(digit1, '12');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('switches language preview between English and Hindi', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LanguageSelectionPage />);

    const hindiRadio = screen.getByRole('radio', { name: /हिन्दी/i });
    await user.click(hindiRadio);
    expect(await screen.findByRole('heading', { name: /अपनी भाषा चुनें/i })).toBeInTheDocument();
  });

  it('renders RaahiAIAssistantButton with tooltip on hover and accessible click handler', async () => {
    const user = userEvent.setup();
    let clicked = 0;
    renderWithProviders(
      <RaahiAIAssistantButton
        onClick={() => {
          clicked += 1;
        }}
      />,
    );

    const btn = screen.getByRole('button', { name: 'Open Raahi AI Assistant' });
    expect(btn).toBeInTheDocument();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    await user.hover(btn);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('How can I help you?');

    await user.unhover(btn);
    await user.click(btn);
    expect(clicked).toBe(1);
  });
});
