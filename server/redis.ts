import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

if (!process.env.REDIS_URL) {
  throw new Error('REDIS_URL não definida no .env');
}

const url = new URL(process.env.REDIS_URL);
const isTLS = url.protocol === 'rediss:';

const redis = new Redis({
  host: url.hostname,
  port: Number(url.port) || (isTLS ? 6380 : 6379),
  username: url.username ? decodeURIComponent(url.username) : undefined,
  password: url.password ? decodeURIComponent(url.password) : undefined,
  tls: isTLS ? { rejectUnauthorized: false } : undefined,
});

redis.on('connect', () => console.log('[Redis] Conectado'));
redis.on('error', (err) => console.error('[Redis] Erro:', err.message));

export default redis;
