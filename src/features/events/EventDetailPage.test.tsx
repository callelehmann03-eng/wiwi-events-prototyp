import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import EventDetailPage from './EventDetailPage';
import type { EventWithCount, EventParticipantRow } from '../../types/database';

const getEvent = vi.fn();
const listParticipants = vi.fn();
vi.mock('./api', async () => {
  const actual = await vi.importActual<typeof import('./api')>('./api');
  return {
    ...actual,
    getEvent: (...args: unknown[]) => getEvent(...args),
    listParticipants: (...args: unknown[]) => listParticipants(...args),
    joinEvent: vi.fn(),
  };
});

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

vi.mock('../chat/ChatPanel', () => ({
  default: ({ eventId, userId, participantNames }: any) => (
    <div data-testid="chat-panel">
      chat for {eventId} as {userId} with {Object.keys(participantNames).length} names
    </div>
  ),
}));

const baseEvent: EventWithCount = {
  id: 'e1',
  creator_id: 'user-1',
  title: 'Bierball im Park',
  description: 'Bringt Getränke mit',
  category: 'sport',
  location_text: 'Treptower Park',
  location_lat: 52.5,
  location_lng: 13.45,
  starts_at: '2026-07-10T17:00:00.000Z',
  max_participants: 10,
  created_at: '2026-07-01T00:00:00.000Z',
  participant_count: 1,
};

const baseParticipants: EventParticipantRow[] = [
  { event_id: 'e1', user_id: 'user-1', joined_at: 'now', name: 'Carl' },
];

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/events/e1']}>
      <Routes>
        <Route path="/events/:id" element={<EventDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('EventDetailPage', () => {
  beforeEach(() => {
    getEvent.mockReset();
    listParticipants.mockReset();
  });

  it('loads and displays event details and participants', async () => {
    getEvent.mockResolvedValue(baseEvent);
    listParticipants.mockResolvedValue(baseParticipants);

    renderPage();

    await waitFor(() => expect(screen.getByText('Bierball im Park')).toBeInTheDocument());
    expect(screen.getByText('Treptower Park')).toBeInTheDocument();
    expect(screen.getByText('Du')).toBeInTheDocument();
  });

  it('shows an error message when loading fails', async () => {
    getEvent.mockRejectedValue(new Error('boom'));
    listParticipants.mockResolvedValue([]);

    renderPage();

    await waitFor(() =>
      expect(screen.getByText('Treffen konnte nicht geladen werden.')).toBeInTheDocument()
    );
  });

  it('renders the ChatPanel with the event id, user id and participant names', async () => {
    getEvent.mockResolvedValue(baseEvent);
    listParticipants.mockResolvedValue(baseParticipants);

    renderPage();

    await waitFor(() => expect(screen.getByTestId('chat-panel')).toBeInTheDocument());
    expect(screen.getByTestId('chat-panel')).toHaveTextContent('chat for e1 as user-1 with 1 names');
  });
});
