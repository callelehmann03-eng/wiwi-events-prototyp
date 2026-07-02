import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from './LoginPage';

const signIn = vi.fn().mockResolvedValue({ error: null });
const signUp = vi.fn().mockResolvedValue({ error: null });

vi.mock('./AuthContext', () => ({
  useAuth: () => ({ signIn, signUp }),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    signIn.mockClear();
    signUp.mockClear();
  });

  it('disables submit until email and password are filled', async () => {
    renderPage();
    const button = screen.getByRole('button', { name: 'Einloggen' });
    expect(button).toBeDisabled();

    await userEvent.type(screen.getByLabelText('E-Mail'), 'a@b.de');
    await userEvent.type(screen.getByLabelText('Passwort'), 'geheim123');

    expect(button).toBeEnabled();
  });

  it('calls signIn with entered credentials on submit', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText('E-Mail'), 'a@b.de');
    await userEvent.type(screen.getByLabelText('Passwort'), 'geheim123');
    await userEvent.click(screen.getByRole('button', { name: 'Einloggen' }));

    expect(signIn).toHaveBeenCalledWith('a@b.de', 'geheim123');
  });
});
