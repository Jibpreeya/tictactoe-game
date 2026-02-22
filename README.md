# 🎮 TicTacToe — OAuth 2.0 · Ranked · vs Bot

A full-featured Tic-tac-toe web application built as a Full Stack Developer test.

## ✅ Features

- **OAuth 2.0 Authentication** — Login via Google, GitHub, or Discord (mock providers included; swap with real Auth0/Okta in production)
- **vs Bot** — Minimax algorithm bot that plays optimally
- **Scoring System** — Win +1pt, Lose −1pt, 3-Win Streak Bonus +1pt (streak resets)
- **Leaderboard** — View all players' scores and stats
- **Persistent Storage** — Scores saved across sessions via `localStorage` (or `window.storage` in Claude artifacts)

## 🚀 Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

## 🔐 OAuth 2.0 Integration (Production)

To integrate real OAuth 2.0 providers, replace the mock login in `App.jsx` with one of:

### Option A: Auth0
```bash
npm install @auth0/auth0-react
```
```jsx
import { Auth0Provider, useAuth0 } from '@auth0/auth0-react'
// Wrap app with <Auth0Provider domain="..." clientId="...">
```

### Option B: NextAuth.js (if using Next.js)
```bash
npm install next-auth
// Configure providers: GoogleProvider, GithubProvider, DiscordProvider
```

### Option C: Okta
```bash
npm install @okta/okta-react @okta/okta-auth-js
```

## 📋 Scoring Rules

| Event | Points |
|-------|--------|
| Win vs Bot | +1 |
| Lose to Bot | −1 |
| Draw | 0 |
| 3-Win Streak Bonus | +1 (streak resets after) |

## 🛠 Tech Stack

- **React 18** + Vite
- **Minimax Algorithm** for unbeatable bot AI
- **localStorage** for persistent score storage
- **CSS-in-JS** (inline styles, no external CSS library needed)

## 📁 Project Structure

```
tictactoe-app/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx     # Entry point + storage polyfill
    └── App.jsx      # Full application (login, game, leaderboard)
```
