export const SECURE_STORE_CHUNK_BYTES = 1800;

export function utf8Length(value: string): number {
  let length = 0;
  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0;
    length += codePoint <= 0x7f ? 1 : codePoint <= 0x7ff ? 2 : codePoint <= 0xffff ? 3 : 4;
  }
  return length;
}

/** Split without breaking Unicode code points or exceeding SecureStore's value limit. */
export function chunkUtf8(value: string, maxBytes = SECURE_STORE_CHUNK_BYTES): string[] {
  if (maxBytes < 1) throw new RangeError('Chunk size must be positive.');
  if (!value) return [''];
  const chunks: string[] = [];
  let current = '';
  let currentBytes = 0;

  for (const character of value) {
    const characterBytes = utf8Length(character);
    if (characterBytes > maxBytes) throw new RangeError('A character exceeds the chunk size.');
    if (current && currentBytes + characterBytes > maxBytes) {
      chunks.push(current);
      current = '';
      currentBytes = 0;
    }
    current += character;
    currentBytes += characterBytes;
  }
  if (current) chunks.push(current);
  return chunks;
}
