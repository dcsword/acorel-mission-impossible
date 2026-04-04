# Changelog

All notable changes to this project are documented in this file.

---

## v1.0.0 — Initial Release

Migrated from a single-file HTML/Firebase app to a modern React + Supabase architecture.

### Features

- **React + Vite frontend** — Component-based architecture with hot module replacement
- **Supabase backend** — PostgreSQL database with Realtime subscriptions replacing Firebase Realtime Database
- **200 trivia questions** across 3 difficulty levels (Easy, Medium, Tricky) covering geography, movies, music, sports, food, science, history, and more
- **Real-time multiplayer** — Players join via 5-letter room codes and see updates instantly
- **Admin-controlled game flow** — Host creates the room, starts the game, and advances questions
- **Live leaderboard** with FLIP slide animations when rankings change
- **15-second countdown timer** with color-coded urgency (green → orange → red)
- **Halftime leaderboard break** after question 27 with 3 questions remaining
- **Final podium** with top-3 display (gold/silver/bronze) and canvas-confetti celebration
- **Player disconnect handling** via Supabase Presence (marks players offline, cleans up on Play Again)
- **Session recovery** — Refreshing the browser mid-game reconnects to the correct screen
- **Atomic score updates** via PostgreSQL RPC function (prevents race conditions)
- **Question selection rules** — Lelystad question guaranteed, no repeats from last game, difficulty distribution enforced
- **Responsive design** — Sidebar collapses to horizontal strip on mobile
- **Play Again** — Host can restart with the same group (offline players are removed)

### Tech Stack

- React 18 (JSX, no TypeScript)
- Vite
- Supabase (PostgreSQL + Realtime + Presence)
- react-router-dom v6
- React Context + useReducer
- Plain CSS (co-located per component)
- canvas-confetti
- Deployed on Vercel
