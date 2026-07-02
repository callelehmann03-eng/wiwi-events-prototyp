import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import CreateEventPage from './CreateEventPage';

const navigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigate };
});

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

const createEvent = vi.fn();
vi.mock('./api', () => ({
  createEvent: (...args: unknown[]) => createEvent(...args),
}));

vi.mock('../map/LocationPicker', () => ({
  default: ({ onChange }: { onChange: (v: unknown) => void }) => (
    <button
      type="button"
      onClick={() => onChange({ text: 'Treptower Park', lat: 52.5, lng: 13.45 })}
    >
      Ort auswählen (Test)
    </button>
  ),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <CreateEventPage />
    </MemoryRouter>
  );
}

describe('CreateEventPage', () => {
  beforeEach(() => {
    navigate.mockReset();
    createEvent.mockReset();
  });

  it('disables submit until title, location and start time are set', async () => {
    renderPage();
    const button = screen.getByRole('button', { name: 'Treffen erstellen' });
    expect(button).toBeDisabled();

    await userEvent.type(screen.getByLabelText('Titel'), 'Bierball im Park');
    await userEvent.click(screen.getByText('Ort auswählen (Test)'));
    await userEvent.type(screen.getByLabelText('Datum & Uhrzeit'), '2026-07-10T17:00');

    expect(button).toBeEnabled();
  });

  it('creates the event and navigates to its detail page', async () => {
    createEvent.mockResolvedValue({ id: 'new-event-id' });
    renderPage();

    await userEvent.type(screen.getByLabelText('Titel'), 'Bierball im Park');
    await userEvent.click(screen.getByText('Ort auswählen (Test)'));
    await userEvent.type(screen.getByLabelText('Datum & Uhrzeit'), '2026-07-10T17:00');
    await userEvent.click(screen.getByRole('button', { name: 'Treffen erstellen' }));

    expect(createEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        creatorId: 'user-1',
        title: 'Bierball im Park',
        locationText: 'Treptower Park',
      })
    );
    expect(navigate).toHaveBeenCalledWith('/events/new-event-id');
  });
});
