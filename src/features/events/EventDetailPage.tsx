import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { getEvent, listParticipants } from './api';
import { CATEGORIES } from './categories';
import JoinButton from './JoinButton';
import ChatPanel from '../chat/ChatPanel';
import type { EventParticipantRow, EventWithCount } from '../../types/database';

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [event, setEvent] = useState<EventWithCount | null>(null);
  const [participants, setParticipants] = useState<EventParticipantRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [eventData, participantsData] = await Promise.all([
        getEvent(id),
        listParticipants(id),
      ]);
      setEvent(eventData);
      setParticipants(participantsData);
    } catch {
      setError('Treffen konnte nicht geladen werden.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <p className="p-4">Lädt…</p>;
  if (error || !event) {
    return <p className="p-4 text-red-600">{error ?? 'Treffen nicht gefunden.'}</p>;
  }

  const meta = CATEGORIES[event.category];
  const alreadyJoined = participants.some((p) => p.user_id === user?.id);

  return (
    <div className="max-w-lg mx-auto p-4">
      <div className="text-sm text-gray-500">
        {meta.icon} {meta.label}
      </div>
      <h1 className="text-xl font-bold mt-1">{event.title}</h1>
      <p className="text-gray-600 mt-1">{formatDateTime(event.starts_at)}</p>
      <p className="text-gray-600">{event.location_text}</p>
      {event.description && <p className="mt-3">{event.description}</p>}

      <div className="mt-4">
        {user && (
          <JoinButton event={event} userId={user.id} alreadyJoined={alreadyJoined} onJoined={load} />
        )}
      </div>

      <div className="mt-6">
        <h2 className="font-semibold mb-2">
          Teilnehmer ({participants.length}
          {event.max_participants !== null ? `/${event.max_participants}` : ''})
        </h2>
        <ul className="text-sm text-gray-700 space-y-1">
          {participants.map((p) => (
            <li key={p.user_id}>{p.user_id === user?.id ? 'Du' : p.name}</li>
          ))}
        </ul>
      </div>

      {user && (
        <ChatPanel
          eventId={event.id}
          userId={user.id}
          participantNames={Object.fromEntries(participants.map((p) => [p.user_id, p.name]))}
        />
      )}
    </div>
  );
}
