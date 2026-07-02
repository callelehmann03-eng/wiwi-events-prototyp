import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from './AuthContext';

vi.mock('../../lib/supabaseClient', () => {
  return {
    supabase: {
      auth: {
        getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
        onAuthStateChange: vi.fn().mockReturnValue({
          data: { subscription: { unsubscribe: vi.fn() } },
        }),
        signInWithPassword: vi.fn().mockResolvedValue({ error: null }),
        signUp: vi.fn().mockResolvedValue({ error: null }),
        signOut: vi.fn().mockResolvedValue({ error: null }),
      },
    },
  };
});

function TestConsumer() {
  const { user, loading, signIn } = useAuth();
  return (
    <div>
      <span data-testid="loading">{loading ? 'loading' : 'ready'}</span>
      <span data-testid="user">{user ? user.email : 'no-user'}</span>
      <button onClick={() => signIn('a@b.de', 'pw')}>login</button>
    </div>
  );
}

describe('AuthProvider', () => {
  beforeEach(() => vi.clearAllMocks());

  it('starts in loading state then resolves with no session', async () => {
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('ready'));
    expect(screen.getByTestId('user')).toHaveTextContent('no-user');
  });

  it('calls supabase signInWithPassword on signIn', async () => {
    const { supabase } = await import('../../lib/supabaseClient');
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('ready'));
    await userEvent.click(screen.getByText('login'));
    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'a@b.de',
      password: 'pw',
    });
  });
});
