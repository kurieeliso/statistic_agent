# Maintenance Agent · Statistics Dashboard

Production-ready React dashboard for the AI Maintenance Agent backend.
Shows tasks, tokens, spend, cache hit ratio, user/project activity, timeline,
and live updates over WebSocket with a REST polling fallback.

## Stack

- React 18 + TypeScript + Vite
- TailwindCSS + shadcn-style UI primitives
- TanStack Query (REST cache, polling fallback)
- Recharts (charts)
- lucide-react (icons)

## Quick start

```bash
cp .env.example .env       # or edit the existing .env
npm install
npm run dev
```

Open http://localhost:5173.

## Environment

```env
VITE_API_URL=http://maintenance-agent-lb-1993859579.eu-north-1.elb.amazonaws.com
VITE_WS_URL=ws://maintenance-agent-lb-1993859579.eu-north-1.elb.amazonaws.com/ws/stats
```

The frontend talks only to the AWS backend — there is no localhost fallback,
no mock data, and no backend code in this repo.

## Architecture

- `src/api/stats.ts` — `getStats(filters)` issues `GET /api/stats` with query params.
- `src/hooks/useStats.ts` — TanStack Query hook; polling enabled only when the
  socket is **not** `connected`.
- `src/hooks/useStatsSocket.ts` — opens `ws://.../ws/stats`, retries every 3–10 s
  with backoff, and writes incoming payloads straight into the React Query
  cache. The UI consumes the cached value uniformly, regardless of source.
- `src/types/stats.ts` — permissive types: every breakdown can be a number,
  number-map, or unknown-map. Components defensively coerce.

## Build

```bash
npm run build       # tsc + vite build
npm run preview
```
