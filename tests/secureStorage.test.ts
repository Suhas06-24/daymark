import { describe, expect, it } from 'vitest';
import { chunkUtf8, utf8Length } from '../src/domain/secureStorage';

describe('SecureStore value chunking', () => {
  it('round-trips Unicode without splitting code points', () => {
    const value = 'Daymark 😀 café '.repeat(300);
    const chunks = chunkUtf8(value, 32);
    expect(chunks.join('')).toBe(value);
    for (const chunk of chunks) expect(utf8Length(chunk)).toBeLessThanOrEqual(32);
  });

  it('handles empty and ASCII values', () => {
    expect(chunkUtf8('')).toEqual(['']);
    expect(chunkUtf8('abc', 2)).toEqual(['ab', 'c']);
  });

  it('rejects unsafe chunk sizes', () => {
    expect(() => chunkUtf8('value', 0)).toThrow(RangeError);
  });
});
