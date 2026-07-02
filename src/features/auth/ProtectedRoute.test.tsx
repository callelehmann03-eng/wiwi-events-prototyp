import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';

const useAuthMock = vi.fn();
vi.mock('./AuthContext', () => ({
  useAuth: () => useAuthMock(),
}));

function renderWithAuth() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <div>Geschützter Inhalt</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<div>Login-Seite</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ProtectedRoute', () => {
  it('shows a loading state while auth is resolving', () => {
    useAuthMock.mockReturnValue({ user: null, loading: true });
    renderWithAuth();
    expect(screen.getByText('Lädt…')).toBeInTheDocument();
  });

  it('redirects to /login when there is no user', () => {
    useAuthMock.mockReturnValue({ user: null, loading: false });
    renderWithAuth();
    expect(screen.getByText('Login-Seite')).toBeInTheDocument();
  });

  it('renders children when a user is present', () => {
    useAuthMock.mockReturnValue({ user: { id: '1' }, loading: false });
    renderWithAuth();
    expect(screen.getByText('Geschützter Inhalt')).toBeInTheDocument();
  });
});
