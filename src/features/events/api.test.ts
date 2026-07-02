import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockQuery } from '../../test/mockSupabaseQuery';

const fromMock = vi.fn();

vi.mock('../../lib/supabaseClient', () => ({
  supabase: { from: (...args: unknown[]) => fromMock(...args) },
}));

import { listEvents, getEvent, createEvent, listParticipants, joinEvent, isEventFull } from './api';

describe('events api', () => {
  beforeEach(() => {
    fromMock.mockReset();
  });

  it('listEvents queries the events_with_counts view', async () => {
    const rows = [{ id: '1', title: 'Bierball', participant_count: 2 }];
    fromMock.mockReturnValue(createMockQuery({ data: rows, error: null }));

    const result = await listEvents();

    expect(fromMock).toHaveBeenCalledWith('events_with_counts');
    expect(result).toEqual(rows);
  });

  it('listEvents filters by category when provided', async () => {
    const query = createMockQuery({ data: [], error: null });
    fromMock.mockReturnValue(query);

    await listEvents('sport');

    expect(query.eq).toHaveBeenCalledWith('category', 'sport');
  });

  it('getEvent throws when supabase returns an error', async () => {
    fromMock.mockReturnValue(createMockQuery({ data: null, error: { message: 'not found' } }));

    await expect(getEvent('missing-id')).rejects.toEqual({ message: 'not found' });
  });

  it('createEvent inserts a row into events and returns the created event', async () => {
    const created = { id: '1', title: 'Bierball' };
    fromMock.mockReturnValue(createMockQuery({ data: created, error: null }));

    const result = await createEvent({
      creatorId: 'user-1',
      title: 'Bierball',
      description: 'Chillen im Park',
      category: 'sport',
      locationText: 'Treptower Park',
      locationLat: 52.5,
      locationLng: 13.45,
      startsAt: '2026-07-10T17:00:00.000Z',
      maxParticipants: 10,
    });

    expect(fromMock).toHaveBeenCalledWith('events');
    expect(result).toEqual(created);
  });

  it('joinEvent inserts a participant row', async () => {
    const query = createMockQuery({ data: null, error: null });
    fromMock.mockReturnValue(query);

    await joinEvent('event-1', 'user-1');

    expect(fromMock).toHaveBeenCalledWith('event_participants');
    expect(query.insert).toHaveBeenCalledWith({ event_id: 'event-1', user_id: 'user-1' });
  });

  it('listParticipants queries the event_participants_with_names view', async () => {
    const rows = [{ event_id: 'e1', user_id: 'u1', joined_at: 'now', name: 'Lisa' }];
    fromMock.mockReturnValue(createMockQuery({ data: rows, error: null }));

    const result = await listParticipants('e1');

    expect(fromMock).toHaveBeenCalledWith('event_participants_with_names');
    expect(result).toEqual(rows);
  });

  describe('isEventFull', () => {
    it('returns false when there is no limit', () => {
      expect(isEventFull({ max_participants: null, participant_count: 50 } as any)).toBe(false);
    });

    it('returns true when participant count reached the limit', () => {
      expect(isEventFull({ max_participants: 5, participant_count: 5 } as any)).toBe(true);
    });

    it('returns false when there is still room', () => {
      expect(isEventFull({ max_participants: 5, participant_count: 3 } as any)).toBe(false);
    });
  });
});
