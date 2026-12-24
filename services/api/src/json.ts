/** JSON that PostgreSQL accepts: without zero bytes and halves of characters, which people's text can hold. */
export const jsonText = (value: unknown) =>
  JSON.stringify(value, (_key, v) => (typeof v === 'string' ? Buffer.from(v.replaceAll('\0', '')).toString() : v));
