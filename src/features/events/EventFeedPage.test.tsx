import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import EventFeedPage from './EventFeedPage';
import type { EventWithCount } from '../../types/database';

const listEvents = vi.fn();
vi.mock('./api', () => ({
  listEvents: (...args: unknown[]) => listEvents(...args),
}));

const sportEvent: EventWithCount = {
  id: 'e1',
  creator_id: 'u1',
  title: 'Bierball im Park',
  description: null,
  category: 'sport',
  location_text: 'Treptower Park',
  location_lat: 52.5,
  location_lng: 13.45,
  starts_at: '2026-07-10T17:00:00.000Z',
  max_participants: 10,
  created_at: '2026-07-01T00:00:00.000Z',
  participant_count: 5,
};

function renderPage() {
  return render(
    <MemoryRouter>
      <EventFeedPage />
    </MemoryRouter>
  );
}

describe('EventFeedPage', () => {
  beforeEach(() => listEvents.mockReset());

  it('loads and displays events on mount', async () => {
    listEvents.mockResolvedValue([sportEvent]);
    renderPage();

    await waitFor(() => expect(screen.getByText('Bierball im Park')).toBeInTheDocument());
    expect(listEvents).toHaveBeenCalledWith(undefined);
  });

  it('shows an empty state when there are no events', async () => {
    listEvents.mockResolvedValue([]);
    renderPage();

    await waitFor(() =>
      expect(screen.getByText('Noch keine Treffen. Leg das erste an!')).toBeInTheDocument()
    );
  });

  it('refetches with the selected category when a filter is clicked', async () => {
    listEvents.mockResolvedValue([]);
    renderPage();
    await waitFor(() => expect(listEvents).toHaveBeenCalledWith(undefined));

    await userEvent.click(screen.getByText(/Sport & Bewegung/));

    await waitFor(() => expect(listEvents).toHaveBeenCalledWith('sport'));
  });
});
