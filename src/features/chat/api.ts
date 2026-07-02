import { supabase } from '../../lib/supabaseClient';
import type { MessageRow } from '../../types/database';

export async function listMessages(eventId: string): Promise<MessageRow[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('event_id', eventId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as MessageRow[];
}

export async function sendMessage(eventId: string, userId: string, content: string): Promise<void> {
  const { error } = await supabase
    .from('messages')
    .insert({ event_id: eventId, user_id: userId, content });
  if (error) throw error;
}

export function subscribeToMessages(
  eventId: string,
  onMessage: (message: MessageRow) => void
): () => void {
  const channel = supabase
    .channel(`messages:${eventId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `event_id=eq.${eventId}` },
      (payload: { new: MessageRow }) => onMessage(payload.new)
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
