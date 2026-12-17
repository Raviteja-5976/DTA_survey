function formatUuid(bytes: Uint8Array): string {
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}

/**
 * Creates a cryptographically random assessment session ID in both browser and Node runtimes.
 * It intentionally throws when Web Crypto is unavailable rather than falling back to weaker randomness.
 */
export function createSessionId(): string {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi) {
    throw new Error('A Web Crypto implementation is required to create an assessment session.');
  }

  if (typeof cryptoApi.randomUUID === 'function') {
    return `sess_${cryptoApi.randomUUID()}`;
  }

  const bytes = new Uint8Array(16);
  cryptoApi.getRandomValues(bytes);
  return `sess_${formatUuid(bytes)}`;
}
