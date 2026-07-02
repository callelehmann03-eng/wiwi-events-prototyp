import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import EventCard from './EventCard';
import type { EventWithCount } from '../../types/database';

const baseEvent: EventWithCount = {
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

function renderCard(event: EventWithCount) {
  return render(
    <MemoryRouter>
      <EventCard event={event} />
    </MemoryRouter>
  );
}

describe('EventCard', () => {
  it('shows title, category label and capacity', () => {
    renderCard(baseEvent);
    expect(screen.getByText('Bierball im Park')).toBeInTheDocument();
    expect(screen.getByText('Sport & Bewegung')).toBeInTheDocument();
    expect(screen.getByText('5/10 dabei')).toBeInTheDocument();
  });

  it('shows an unbounded capacity label when there is no limit', () => {
    renderCard({ ...baseEvent, max_participants: null });
    expect(screen.getByText('5 dabei')).toBeInTheDocument();
  });

  it('links to the event detail page', () => {
    renderCard(baseEvent);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/events/e1');
  });
});
