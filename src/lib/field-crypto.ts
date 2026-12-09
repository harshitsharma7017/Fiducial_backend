import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';

// Encryption of sensitive identifiers kept in the database (the client's Aadhaar number):
// AES-256-GCM, each value with its own random IV, stored as "v1:<iv>:<tag>:<data>" (base64).
// The key is set once at start (useFieldKey); values are never logged.

let key: Buffer | null = null;

/** Sets the key: DATA_ENCRYPTION_KEY when given, else one derived from the JWT secret. */
export function useFieldKey(config: { DATA_ENCRYPTION_KEY?: string; JWT_SECRET: string }): void {
  key = config.DATA_ENCRYPTION_KEY
    ? Buffer.from(config.DATA_ENCRYPTION_KEY, 'base64')
    : Buffer.from(hkdfSync('sha256', config.JWT_SECRET, 'fiducial', 'field-encryption', 32));
}

function current(): Buffer {
  if (!key) throw new Error('The field encryption key is not set');
  return key;
}

export function encryptField(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', current(), iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return ['v1', iv, cipher.getAuthTag(), data]
    .map((part) => (typeof part === 'string' ? part : part.toString('base64')))
    .join(':');
}

export function decryptField(stored: string): string {
  const [version, iv, tag, data] = stored.split(':');
  if (version !== 'v1' || !iv || !tag || !data) throw new Error('Not an encrypted field');
  const decipher = createDecipheriv('aes-256-gcm', current(), Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString(
    'utf8',
  );
}
