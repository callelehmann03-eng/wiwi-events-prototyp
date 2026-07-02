import { describe, it, expect } from 'vitest';
import { supabase } from './supabaseClient';

describe('supabaseClient', () => {
  it('creates a client instance with a from() method', () => {
    expect(supabase).toBeDefined();
    expect(typeof supabase.from).toBe('function');
  });
});
