import { useState } from 'react';
import { joinEvent, isEventFull } from './api';
import type { EventWithCount } from '../../types/database';

interface JoinButtonProps {
  event: EventWithCount;
  userId: string;
  alreadyJoined: boolean;
  onJoined: () => void;
}

export default function JoinButton({ event, userId, alreadyJoined, onJoined }: JoinButtonProps) {
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const full = isEventFull(event);

  async function handleJoin() {
    setJoining(true);
    setError(null);
    try {
      await joinEvent(event.id, userId);
      onJoined();
    } catch {
      setError('Beitreten hat nicht geklappt.');
    } finally {
      setJoining(false);
    }
  }

  if (alreadyJoined) {
    return <p className="font-medium text-green-700">Du bist dabei!</p>;
  }

  return (
    <div>
      <button
        onClick={handleJoin}
        disabled={joining || full}
        className="bg-blue-600 text-white rounded px-4 py-2 disabled:opacity-50"
      >
        {full ? 'Ausgebucht' : 'Dabei!'}
      </button>
      {error && <p className="text-red-600 text-sm mt-1">{error}</p>}
    </div>
  );
}
