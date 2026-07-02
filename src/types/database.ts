export type EventCategory =
  | 'party'
  | 'sport'
  | 'lerngruppe'
  | 'ankuendigung'
  | 'sonstiges';

export interface EventRow {
  id: string;
  creator_id: string;
  title: string;
  description: string | null;
  category: EventCategory;
  location_text: string;
  location_lat: number;
  location_lng: number;
  starts_at: string;
  max_participants: number | null;
  created_at: string;
}

export interface EventWithCount extends EventRow {
  participant_count: number;
}

export interface EventParticipantRow {
  event_id: string;
  user_id: string;
  joined_at: string;
  name: string;
}

export interface MessageRow {
  id: string;
  event_id: string;
  user_id: string;
  content: string;
  created_at: string;
}
