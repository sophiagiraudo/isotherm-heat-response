import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { useLang } from './i18n';

describe('App', () => {
  it('renders the briefing with onboarding and switches language', async () => {
    useLang.setState({ lang: 'en', introSeen: false });
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Friday will be the hottest day/);
    expect(screen.getByText(/helps a city’s heat team/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'ES' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/viernes será el día más caluroso/);
  });
});
