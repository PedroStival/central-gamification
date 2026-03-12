import express from 'express';
import cors from 'cors';
import redis from './redis.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

const KEYS = {
  teams: 'gamificacao:teams',
  activities: 'gamificacao:activities',
  tournaments: 'gamificacao:tournaments',
} as const;

type Resource = keyof typeof KEYS;

// GET /api/:resource
app.get('/api/:resource', async (req, res) => {
  const resource = req.params.resource as Resource;
  if (!KEYS[resource]) return res.status(404).json({ error: 'Recurso inválido' });

  const data = await redis.get(KEYS[resource]);
  res.json(data ? JSON.parse(data) : []);
});

// PUT /api/:resource
app.put('/api/:resource', async (req, res) => {
  const resource = req.params.resource as Resource;
  if (!KEYS[resource]) return res.status(404).json({ error: 'Recurso inválido' });

  await redis.set(KEYS[resource], JSON.stringify(req.body));
  res.json({ ok: true });
});

// DELETE /api/reset — limpa times e torneios (atividades são preservadas)
app.delete('/api/reset', async (_req, res) => {
  await Promise.all([redis.del(KEYS.teams), redis.del(KEYS.tournaments)]);
  res.json({ ok: true });
});

const PORT = 3001;
app.listen(PORT, () => console.log(`[Server] API rodando em http://localhost:${PORT}`));
