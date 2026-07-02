import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockQuery } from '../../test/mockSupabaseQuery';

const fromMock = vi.fn();
const onMock = vi.fn();
const subscribeMock = vi.fn();
const removeChannelMock = vi.fn();
const channelMock = vi.fn();

vi.mock('../../lib/supabaseClient', () => ({
  supabase: {
    from: (...args: unknown[]) => fromMock(...args),
    channel: (...args: unknown[]) => channelMock(...args),
    removeChannel: (...args: unknown[]) => removeChannelMock(...args),
  },
}));

import { listMessages, sendMessage, subscribeToMessages } from './api';

describe('chat api', () => {
  beforeEach(() => {
    fromMock.mockReset();
    onMock.mockReset();
    subscribeMock.mockReset();
    removeChannelMock.mockReset();
    channelMock.mockReset();

    const channelBuilder: any = {};
    channelBuilder.on = onMock.mockReturnValue(channelBuilder);
    channelBuilder.subscribe = subscribeMock.mockReturnValue(channelBuilder);
    channelMock.mockReturnValue(channelBuilder);
  });

  it('listMessages queries messages ordered by creation time', async () => {
    const rows = [{ id: 'm1', event_id: 'e1', user_id: 'u1', content: 'Hi', created_at: 'now' }];
    fromMock.mockReturnValue(createMockQuery({ data: rows, error: null }));

    const result = await listMessages('e1');

    expect(fromMock).toHaveBeenCalledWith('messages');
    expect(result).toEqual(rows);
  });

  it('sendMessage inserts a row with event, user and content', async () => {
    const query = createMockQuery({ data: null, error: null });
    fromMock.mockReturnValue(query);

    await sendMessage('e1', 'u1', 'Hi');

    expect(query.insert).toHaveBeenCalledWith({ event_id: 'e1', user_id: 'u1', content: 'Hi' });
  });

  it('subscribeToMessages subscribes to inserts for the given event and returns an unsubscribe function', () => {
    const onMessage = vi.fn();
    const unsubscribe = subscribeToMessages('e1', onMessage);

    expect(channelMock).toHaveBeenCalledWith('messages:e1');
    expect(onMock).toHaveBeenCalledWith(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: 'event_id=eq.e1' },
      expect.any(Function)
    );

    const handler = onMock.mock.calls[0][2];
    handler({ new: { id: 'm2', content: 'Hallo' } });
    expect(onMessage).toHaveBeenCalledWith({ id: 'm2', content: 'Hallo' });

    unsubscribe();
    expect(removeChannelMock).toHaveBeenCalled();
  });
});
