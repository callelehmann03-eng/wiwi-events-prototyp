import { vi } from 'vitest';

export interface MockQueryResult<T> {
  data: T;
  error: { message: string } | null;
}

export function createMockQuery<T>(result: MockQueryResult<T>) {
  const query: any = {};
  const chain = ['select', 'insert', 'update', 'eq', 'order'];
  for (const method of chain) {
    query[method] = vi.fn(() => query);
  }
  query.single = vi.fn(() => Promise.resolve(result));
  query.then = (
    resolve: (value: MockQueryResult<T>) => void,
    reject?: (reason: unknown) => void
  ) => Promise.resolve(result).then(resolve, reject);
  return query;
}
