import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ChatPanel from './ChatPanel';

const listMessages = vi.fn();
const sendMessage = vi.fn();
const subscribeToMessages = vi.fn();

vi.mock('./api', () => ({
  listMessages: (...args: unknown[]) => listMessages(...args),
  sendMessage: (...args: unknown[]) => sendMessage(...args),
  subscribeToMessages: (...args: unknown[]) => subscribeToMessages(...args),
}));

describe('ChatPanel', () => {
  beforeEach(() => {
    listMessages.mockReset();
    sendMessage.mockReset();
    subscribeToMessages.mockReset();
    subscribeToMessages.mockReturnValue(vi.fn());
  });

  it('loads and displays existing messages with resolved names', async () => {
    listMessages.mockResolvedValue([
      { id: 'm1', event_id: 'e1', user_id: 'other-user', content: 'Hallo!', created_at: 'now' },
    ]);

    render(<ChatPanel eventId="e1" userId="me" participantNames={{ 'other-user': 'Lisa' }} />);

    await waitFor(() => expect(screen.getByText('Hallo!')).toBeInTheDocument());
    expect(screen.getByText('Lisa:')).toBeInTheDocument();
  });

  it('sends a message and clears the input', async () => {
    listMessages.mockResolvedValue([]);
    sendMessage.mockResolvedValue(undefined);

    render(<ChatPanel eventId="e1" userId="me" participantNames={{}} />);
    await waitFor(() => expect(listMessages).toHaveBeenCalled());

    const input = screen.getByLabelText('Nachricht');
    await userEvent.type(input, 'Bringe ich noch was mit?');
    await userEvent.click(screen.getByRole('button', { name: 'Senden' }));

    expect(sendMessage).toHaveBeenCalledWith('e1', 'me', 'Bringe ich noch was mit?');
    expect(input).toHaveValue('');
  });

  it('appends realtime messages received via subscription', async () => {
    listMessages.mockResolvedValue([]);
    let receive: (message: unknown) => void = () => {};
    subscribeToMessages.mockImplementation((_eventId: string, cb: (m: unknown) => void) => {
      receive = cb;
      return vi.fn();
    });

    render(<ChatPanel eventId="e1" userId="me" participantNames={{ 'other-user': 'Tom' }} />);
    await waitFor(() => expect(listMessages).toHaveBeenCalled());

    receive({
      id: 'm2',
      event_id: 'e1',
      user_id: 'other-user',
      content: 'Bin gleich da',
      created_at: 'now',
    });

    await waitFor(() => expect(screen.getByText('Bin gleich da')).toBeInTheDocument());
    expect(screen.getByText('Tom:')).toBeInTheDocument();
  });
});
