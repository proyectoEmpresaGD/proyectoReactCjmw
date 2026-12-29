import cors from 'cors';

const siteOrigins = [
  'https://proyecto-react-cjmw-neon.vercel.app',
  'https://cjmw-worldwide.vercel.app',
  'https://cjmw.eu',
  'https://www.cjmw.eu',
  'https://bassari.eu',
  'https://www.bassari.eu',
  'https://img.bassari.eu',
  'http://127.0.0.1:5173',
  'http://localhost:5173'
];

const localOrigins = [8080, 1234, 5173, 5174].flatMap((port) => [
  `http://localhost:${port}`, `http://127.0.0.1:${port}`,
]);

export const corsMiddleware = ({ acceptedOrigins } = {}) => {
  const allowed = new Set(acceptedOrigins ?? [
    ...siteOrigins,
    ...(process.env.NODE_ENV === 'production' ? [] : localOrigins),
    ...(process.env.CORS_ALLOWED_ORIGINS ?? '').split(',').map((origin) => origin.trim()).filter(Boolean),
  ]);

  return cors({
    credentials: true,
    origin: (origin, callback) => {
      if (!origin) return callback(null, false);
      if (allowed.has(origin)) return callback(null, true);
      const error = new Error('Origen no autorizado.');
      error.status = 403;
      return callback(error);
    },
  });
};
