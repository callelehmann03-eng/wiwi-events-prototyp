import { supabase } from '../../lib/supabaseClient';
import type {
  EventCategory,
  EventRow,
  EventWithCount,
  EventParticipantRow,
} from '../../types/database';

export interface CreateEventInput {
  creatorId: string;
  title: string;
  description: string;
  category: EventCategory;
  locationText: string;
  locationLat: number;
  locationLng: number;
  startsAt: string;
  maxParticipants: number | null;
}

export async function listEvents(category?: EventCategory): Promise<EventWithCount[]> {
  let query = supabase
    .from('events_with_counts')
    .select('*')
    .order('starts_at', { ascending: true });

  if (category) {
    query = query.eq('category', category);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as EventWithCount[];
}

export async function getEvent(id: string): Promise<EventWithCount> {
  const { data, error } = await supabase
    .from('events_with_counts')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data as EventWithCount;
}

export async function createEvent(input: CreateEventInput): Promise<EventRow> {
  const { data, error } = await supabase
    .from('events')
    .insert({
      creator_id: input.creatorId,
      title: input.title,
      description: input.description,
      category: input.category,
      location_text: input.locationText,
      location_lat: input.locationLat,
      location_lng: input.locationLng,
      starts_at: input.startsAt,
      max_participants: input.maxParticipants,
    })
    .select()
    .single();
  if (error) throw error;
  return data as EventRow;
}

export async function listParticipants(eventId: string): Promise<EventParticipantRow[]> {
  const { data, error } = await supabase
    .from('event_participants_with_names')
    .select('*')
    .eq('event_id', eventId);
  if (error) throw error;
  return (data ?? []) as EventParticipantRow[];
}

export async function joinEvent(eventId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('event_participants')
    .insert({ event_id: eventId, user_id: userId });
  if (error) throw error;
}

export function isEventFull(event: EventWithCount): boolean {
  if (event.max_participants === null) return false;
  return event.participant_count >= event.max_participants;
}
