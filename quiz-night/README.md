# Quiz Night — Team Edition

A real-time multiplayer trivia game where one player hosts a room and others join via a 5-letter code. 30 questions, 3 difficulty levels, live leaderboard, and a confetti-filled podium at the end.

<!-- screenshot here -->

---

## Tech Stack

- **Frontend:** React 18 + Vite (JavaScript, .jsx)
- **Database & Realtime:** Supabase (PostgreSQL + Realtime + Presence)
- **Routing:** react-router-dom v6
- **State:** React Context + useReducer
- **Styling:** Plain CSS (co-located per component)
- **Hosting:** Vercel
- **Confetti:** canvas-confetti

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- npm (comes with Node.js)
- A free [Supabase](https://supabase.com/) account

---

## Setup

### 1. Clone the repo

```bash
git clone <your-repo-url>
cd quiz-night
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create a Supabase project

1. Go to [supabase.com](https://supabase.com/) and create a new project
2. Wait for the project to finish provisioning

### 4. Set up the database

1. In your Supabase dashboard, go to **SQL Editor**
2. Open the file [`supabase/schema.sql`](supabase/schema.sql) from this repo
3. Copy the entire contents, paste into the SQL Editor, and click **Run**

This creates the `games` and `players` tables, indexes, and the `update_scores` RPC function.

### 5. Enable Realtime

1. In Supabase, go to **Database > Replication**
2. Enable replication for the `games` table
3. Enable replication for the `players` table

### 6. Create the .env file

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

You can find these values in your Supabase dashboard under **Settings > API**.

### 7. Start the dev server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the development server with hot reload |
| `npm run build` | Build for production (output in `dist/`) |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

---

## Deployment to Vercel

### First-time setup

1. Push your code to a GitHub repository
2. Go to [vercel.com](https://vercel.com/) and sign in with GitHub
3. Click **Add New Project** and import your repository
4. Configure the project:
   - **Framework Preset:** Vite
   - **Root Directory:** `./` (or `quiz-night` if the repo root is one level up)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. Add environment variables:
   - `VITE_SUPABASE_URL` — your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` — your Supabase anon key
6. Click **Deploy**

### Subsequent deployments

Every push to `main` will automatically deploy via Vercel.

### Important: Add a rewrite rule

Since this is a single-page app with client-side routing, create a `vercel.json` in the project root:

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

This ensures that routes like `/lobby` and `/game` work when accessed directly.

---

## Documentation

- [Player Guide](docs/PLAYER-GUIDE.md) — How to play the game (for non-developers)
- [Architecture](docs/ARCHITECTURE.md) — System design, data flow, and state management
- [Database](docs/DATABASE.md) — Schema, RLS policies, and setup SQL
- [Development](docs/DEVELOPMENT.md) — Workflow, conventions, and how to contribute
- [Changelog](docs/CHANGELOG.md) — Version history

---

## License

MIT
