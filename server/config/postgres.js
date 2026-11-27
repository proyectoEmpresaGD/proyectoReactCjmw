export function postgresOptions(env = process.env) {
  if (env.NODE_ENV === 'production') {
    const url = URL.parse(env.DATABASE_URL ?? '');
    if (!url || !['postgres:', 'postgresql:'].includes(url.protocol)) {
      throw new Error('Configura DATABASE_URL con una URL válida de PostgreSQL.');
    }
    // pg deja que los parámetros SSL de la URL sustituyan la opción ssl del Pool.
    const sslModes = url.searchParams.getAll('sslmode');
    if (sslModes.length > 1 || (sslModes.length === 1 && sslModes[0] !== 'verify-full')) {
      throw new Error('En producción, DATABASE_URL debe omitir sslmode o usar sslmode=verify-full.');
    }
    // La URL se limita a un modo estricto cuando incluye opciones SSL adicionales.
    url.searchParams.set('sslmode', 'verify-full');
    return { connectionString: url.toString(), ssl: { rejectUnauthorized: true } };
  }

  return { connectionString: env.DATABASE_URL };
}
