import { useEffect, useState, type FormEvent } from 'react';
import { listMessages, sendMessage, subscribeToMessages } from './api';
import type { MessageRow } from '../../types/database';

interface ChatPanelProps {
  eventId: string;
  userId: string;
  participantNames: Record<string, string>;
}

export default function ChatPanel({ eventId, userId, participantNames }: ChatPanelProps) {
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    listMessages(eventId).then((initial) => {
      if (active) {
        setMessages(initial);
        setLoading(false);
      }
    });

    const unsubscribe = subscribeToMessages(eventId, (message) => {
      setMessages((current) => [...current, message]);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [eventId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const content = draft.trim();
    if (!content) return;
    setDraft('');
    await sendMessage(eventId, userId, content);
  }

  function nameFor(senderId: string): string {
    if (senderId === userId) return 'Du';
    return participantNames[senderId] ?? 'Unbekannt';
  }

  return (
    <div className="mt-6 border-t pt-4">
      <h2 className="font-semibold mb-2">Chat</h2>
      {loading && <p>Lädt…</p>}
      <ul className="space-y-1 max-h-64 overflow-y-auto text-sm">
        {messages.map((message) => (
          <li key={message.id}>
            <span className="font-medium">{nameFor(message.user_id)}: </span>
            <span>{message.content}</span>
          </li>
        ))}
      </ul>
      <form onSubmit={handleSubmit} className="flex gap-2 mt-3">
        <input
          aria-label="Nachricht"
          className="flex-1 border rounded px-3 py-2"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Nachricht schreiben…"
        />
        <button type="submit" className="bg-blue-600 text-white rounded px-4 py-2">
          Senden
        </button>
      </form>
    </div>
  );
}
