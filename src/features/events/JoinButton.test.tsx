import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import JoinButton from './JoinButton';
import type { EventWithCount } from '../../types/database';

const joinEvent = vi.fn();
vi.mock('./api', async () => {
  const actual = await vi.importActual<typeof import('./api')>('./api');
  return { ...actual, joinEvent: (...args: unknown[]) => joinEvent(...args) };
});

const baseEvent: EventWithCount = {
  id: 'e1',
  creator_id: 'creator-1',
  title: 'Bierball',
  description: null,
  category: 'sport',
  location_text: 'Park',
  location_lat: 0,
  location_lng: 0,
  starts_at: '2026-07-10T17:00:00.000Z',
  max_participants: 2,
  created_at: '2026-07-01T00:00:00.000Z',
  participant_count: 1,
};

describe('JoinButton', () => {
  beforeEach(() => joinEvent.mockReset());

  it('shows a confirmation message when the user already joined', () => {
    render(<JoinButton event={baseEvent} userId="user-1" alreadyJoined onJoined={vi.fn()} />);
    expect(screen.getByText('Du bist dabei!')).toBeInTheDocument();
  });

  it('joins the event and calls onJoined on click', async () => {
    joinEvent.mockResolvedValue(undefined);
    const onJoined = vi.fn();
    render(
      <JoinButton event={baseEvent} userId="user-1" alreadyJoined={false} onJoined={onJoined} />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Dabei!' }));

    expect(joinEvent).toHaveBeenCalledWith('e1', 'user-1');
    expect(onJoined).toHaveBeenCalled();
  });

  it('disables the button and shows "Ausgebucht" when the event is full', () => {
    render(
      <JoinButton
        event={{ ...baseEvent, participant_count: 2 }}
        userId="user-1"
        alreadyJoined={false}
        onJoined={vi.fn()}
      />
    );
    const button = screen.getByRole('button', { name: 'Ausgebucht' });
    expect(button).toBeDisabled();
  });
});
