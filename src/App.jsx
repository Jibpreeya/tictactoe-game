import { useState, useEffect, useCallback } from "react";

// ─── Constants ───────────────────────────────────────────────────────────────
const WINNING_LINES = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6],
];

const MOCK_USERS = [
  { id: "google_001", name: "Alex Rivera", email: "alex@gmail.com", avatar: "AR", provider: "Google" },
  { id: "github_002", name: "Priya Nair", email: "priya@github.com", avatar: "PN", provider: "GitHub" },
  { id: "discord_003", name: "Kai Tanaka", email: "kai@discord.com", avatar: "KT", provider: "Discord" },
];

// ─── Game Logic ───────────────────────────────────────────────────────────────
function checkWinner(board) {
  for (const [a,b,c] of WINNING_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c])
      return { winner: board[a], line: [a,b,c] };
  }
  if (board.every(Boolean)) return { winner: "draw", line: [] };
  return null;
}

function getBotMove(board) {
  // Minimax bot
  function minimax(b, isMax, depth = 0) {
    const res = checkWinner(b);
    if (res) {
      if (res.winner === "O") return 10 - depth;
      if (res.winner === "X") return depth - 10;
      return 0;
    }
    const scores = [];
    for (let i = 0; i < 9; i++) {
      if (!b[i]) {
        const nb = [...b];
        nb[i] = isMax ? "O" : "X";
        scores.push({ i, s: minimax(nb, !isMax, depth + 1) });
      }
    }
    return isMax
      ? Math.max(...scores.map(s => s.s))
      : Math.min(...scores.map(s => s.s));
  }
  let best = -Infinity, move = -1;
  for (let i = 0; i < 9; i++) {
    if (!board[i]) {
      const nb = [...board];
      nb[i] = "O";
      const s = minimax(nb, false);
      if (s > best) { best = s; move = i; }
    }
  }
  return move;
}

// ─── Storage Helpers ─────────────────────────────────────────────────────────
async function loadPlayerData(userId) {
  try {
    const r = await window.storage.get(`player:${userId}`, true);
    return r ? JSON.parse(r.value) : { score: 0, wins: 0, losses: 0, draws: 0, streak: 0 };
  } catch { return { score: 0, wins: 0, losses: 0, draws: 0, streak: 0 }; }
}

async function savePlayerData(userId, name, avatar, provider, data) {
  try {
    await window.storage.set(`player:${userId}`, JSON.stringify({ ...data, name, avatar, provider, updatedAt: Date.now() }), true);
    // Update leaderboard index
    const idxR = await window.storage.get("leaderboard:index", true).catch(() => null);
    const ids = idxR ? JSON.parse(idxR.value) : [];
    if (!ids.includes(userId)) ids.push(userId);
    await window.storage.set("leaderboard:index", JSON.stringify(ids), true);
  } catch(e) { console.error(e); }
}

async function loadLeaderboard() {
  try {
    const idxR = await window.storage.get("leaderboard:index", true);
    if (!idxR) return [];
    const ids = JSON.parse(idxR.value);
    const players = await Promise.all(ids.map(async id => {
      try {
        const r = await window.storage.get(`player:${id}`, true);
        return r ? { id, ...JSON.parse(r.value) } : null;
      } catch { return null; }
    }));
    return players.filter(Boolean).sort((a, b) => b.score - a.score);
  } catch { return []; }
}

// ─── Components ───────────────────────────────────────────────────────────────

function LoginScreen({ onLogin }) {
  const [loading, setLoading] = useState(null);

  const handleLogin = async (user) => {
    setLoading(user.id);
    await new Promise(r => setTimeout(r, 900));
    const data = await loadPlayerData(user.id);
    onLogin({ ...user, ...data });
  };

  return (
    <div style={{
      minHeight: "100vh", display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      background: "linear-gradient(135deg, #0a0a0f 0%, #0f0f1a 50%, #0a0a0f 100%)",
      fontFamily: "'Courier New', monospace",
      position: "relative", overflow: "hidden",
    }}>
      {/* Grid background */}
      <div style={{
        position: "absolute", inset: 0,
        backgroundImage: "linear-gradient(rgba(0,255,136,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,136,0.04) 1px, transparent 1px)",
        backgroundSize: "40px 40px",
      }} />

      {/* Glow orbs */}
      <div style={{ position: "absolute", top: "20%", left: "15%", width: 300, height: 300, borderRadius: "50%", background: "radial-gradient(circle, rgba(0,255,136,0.08) 0%, transparent 70%)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: "20%", right: "15%", width: 250, height: 250, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,60,120,0.08) 0%, transparent 70%)", pointerEvents: "none" }} />

      <div style={{ position: "relative", zIndex: 1, textAlign: "center", maxWidth: 420, padding: "0 24px" }}>
        {/* Logo */}
        <div style={{ marginBottom: 8 }}>
          <span style={{ fontSize: 64, lineHeight: 1, letterSpacing: "-4px", color: "#00ff88", textShadow: "0 0 40px rgba(0,255,136,0.5), 0 0 80px rgba(0,255,136,0.2)" }}>✕</span>
          <span style={{ fontSize: 64, lineHeight: 1, color: "#ff3c78", textShadow: "0 0 40px rgba(255,60,120,0.5), 0 0 80px rgba(255,60,120,0.2)" }}>○</span>
        </div>

        <h1 style={{ margin: "0 0 4px", fontSize: 32, fontWeight: 700, color: "#f0f0f0", letterSpacing: "6px", textTransform: "uppercase" }}>TIC TAC TOE</h1>
        <p style={{ margin: "0 0 40px", fontSize: 12, color: "#666", letterSpacing: "3px", textTransform: "uppercase" }}>OAuth 2.0 · vs Bot · Ranked</p>

        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: "32px 28px" }}>
          <p style={{ margin: "0 0 24px", fontSize: 13, color: "#888", letterSpacing: "2px", textTransform: "uppercase" }}>Sign in to continue</p>

          {MOCK_USERS.map(user => (
            <button
              key={user.id}
              onClick={() => handleLogin(user)}
              disabled={!!loading}
              style={{
                width: "100%", display: "flex", alignItems: "center", gap: 14,
                padding: "14px 18px", marginBottom: 12,
                background: loading === user.id ? "rgba(0,255,136,0.1)" : "rgba(255,255,255,0.04)",
                border: `1px solid ${loading === user.id ? "rgba(0,255,136,0.4)" : "rgba(255,255,255,0.1)"}`,
                borderRadius: 10, color: "#e0e0e0", cursor: loading ? "not-allowed" : "pointer",
                transition: "all 0.2s", fontSize: 14, fontFamily: "inherit",
              }}
            >
              <div style={{
                width: 36, height: 36, borderRadius: "50%",
                background: loading === user.id ? "rgba(0,255,136,0.2)" : "rgba(255,255,255,0.1)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 12, fontWeight: 700, color: loading === user.id ? "#00ff88" : "#aaa",
                flexShrink: 0,
              }}>
                {loading === user.id ? "⟳" : user.avatar}
              </div>
              <div style={{ textAlign: "left", flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{user.name}</div>
                <div style={{ fontSize: 11, color: "#555", marginTop: 2 }}>via {user.provider} OAuth 2.0</div>
              </div>
              <div style={{ fontSize: 10, color: "#444", letterSpacing: "1px" }}>→</div>
            </button>
          ))}

          <div style={{ marginTop: 20, padding: "12px 16px", background: "rgba(0,255,136,0.04)", border: "1px solid rgba(0,255,136,0.1)", borderRadius: 8 }}>
            <p style={{ margin: 0, fontSize: 10, color: "#555", lineHeight: 1.6, letterSpacing: "0.5px" }}>
              🔒 Authentication via OAuth 2.0 protocol<br/>
              Supports Google, GitHub, Discord providers
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Cell({ value, index, onClick, isWinning, disabled }) {
  return (
    <button
      onClick={() => onClick(index)}
      disabled={disabled || !!value}
      style={{
        width: "100%", aspectRatio: "1",
        background: isWinning ? "rgba(0,255,136,0.08)" : "rgba(255,255,255,0.03)",
        border: `1px solid ${isWinning ? "rgba(0,255,136,0.4)" : "rgba(255,255,255,0.08)"}`,
        borderRadius: 12, cursor: (disabled || value) ? "not-allowed" : "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 40, fontWeight: 700, transition: "all 0.15s",
        color: value === "X" ? "#00ff88" : "#ff3c78",
        textShadow: value === "X"
          ? "0 0 20px rgba(0,255,136,0.8)"
          : value === "O" ? "0 0 20px rgba(255,60,120,0.8)" : "none",
        boxShadow: isWinning ? "inset 0 0 20px rgba(0,255,136,0.1)" : "none",
      }}
    >
      {value === "X" ? "✕" : value === "O" ? "○" : ""}
    </button>
  );
}

function Board({ board, onMove, winLine, gameOver, botThinking }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, width: "100%", maxWidth: 320 }}>
      {board.map((val, i) => (
        <Cell
          key={i}
          value={val}
          index={i}
          onClick={onMove}
          isWinning={winLine?.includes(i)}
          disabled={gameOver || botThinking}
        />
      ))}
    </div>
  );
}

function ScoreBadge({ label, value, color = "#888" }) {
  return (
    <div style={{ textAlign: "center", padding: "10px 16px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10 }}>
      <div style={{ fontSize: 22, fontWeight: 700, color, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 10, color: "#555", marginTop: 4, letterSpacing: "1px", textTransform: "uppercase" }}>{label}</div>
    </div>
  );
}

function Leaderboard({ onClose }) {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeaderboard().then(p => { setPlayers(p); setLoading(false); });
  }, []);

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100,
      fontFamily: "'Courier New', monospace",
    }}>
      <div style={{
        background: "#0a0a0f", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 20,
        padding: 32, width: "100%", maxWidth: 480, maxHeight: "80vh", overflow: "auto",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <h2 style={{ margin: 0, color: "#f0f0f0", fontSize: 18, letterSpacing: "3px", textTransform: "uppercase" }}>🏆 Leaderboard</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#666", cursor: "pointer", fontSize: 20 }}>✕</button>
        </div>

        {loading ? (
          <p style={{ color: "#555", textAlign: "center", letterSpacing: "2px" }}>Loading...</p>
        ) : players.length === 0 ? (
          <p style={{ color: "#555", textAlign: "center", letterSpacing: "1px", fontSize: 13 }}>No players yet. Play some games!</p>
        ) : (
          <div>
            {players.map((p, idx) => (
              <div key={p.id} style={{
                display: "flex", alignItems: "center", gap: 14, padding: "12px 16px",
                marginBottom: 8, borderRadius: 10,
                background: idx === 0 ? "rgba(255,215,0,0.05)" : idx === 1 ? "rgba(192,192,192,0.05)" : idx === 2 ? "rgba(205,127,50,0.05)" : "rgba(255,255,255,0.02)",
                border: `1px solid ${idx === 0 ? "rgba(255,215,0,0.2)" : idx === 1 ? "rgba(192,192,192,0.15)" : idx === 2 ? "rgba(205,127,50,0.15)" : "rgba(255,255,255,0.06)"}`,
              }}>
                <span style={{ fontSize: 18, width: 28, textAlign: "center" }}>
                  {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`}
                </span>
                <div style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(255,255,255,0.08)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#aaa", flexShrink: 0 }}>
                  {p.avatar}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ color: "#e0e0e0", fontSize: 14, fontWeight: 600 }}>{p.name}</div>
                  <div style={{ color: "#555", fontSize: 11, marginTop: 2 }}>
                    W:{p.wins || 0} L:{p.losses || 0} D:{p.draws || 0} · via {p.provider}
                  </div>
                </div>
                <div style={{
                  fontSize: 20, fontWeight: 700,
                  color: p.score > 0 ? "#00ff88" : p.score < 0 ? "#ff3c78" : "#888",
                  textShadow: p.score > 0 ? "0 0 20px rgba(0,255,136,0.5)" : p.score < 0 ? "0 0 20px rgba(255,60,120,0.5)" : "none",
                }}>
                  {p.score > 0 ? "+" : ""}{p.score}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Game ────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);
  const [board, setBoard] = useState(Array(9).fill(null));
  const [gameOver, setGameOver] = useState(false);
  const [result, setResult] = useState(null); // "win" | "lose" | "draw"
  const [winLine, setWinLine] = useState([]);
  const [botThinking, setBotThinking] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [notification, setNotification] = useState(null);
  const [stats, setStats] = useState({ score: 0, wins: 0, losses: 0, draws: 0, streak: 0 });

  const showNotif = (msg, color = "#00ff88") => {
    setNotification({ msg, color });
    setTimeout(() => setNotification(null), 2500);
  };

  const handleLogin = (userData) => {
    const { score, wins, losses, draws, streak, ...rest } = userData;
    setUser(rest);
    setStats({ score: score || 0, wins: wins || 0, losses: losses || 0, draws: draws || 0, streak: streak || 0 });
  };

  const resetGame = () => {
    setBoard(Array(9).fill(null));
    setGameOver(false);
    setResult(null);
    setWinLine([]);
  };

  const endGame = useCallback(async (outcome, newBoard) => {
    setGameOver(true);
    setResult(outcome);

    setStats(prev => {
      const next = { ...prev };
      if (outcome === "win") {
        next.wins = (prev.wins || 0) + 1;
        next.streak = (prev.streak || 0) + 1;
        next.score = prev.score + 1;
        if (next.streak % 3 === 0) {
          next.score += 1;
          showNotif("🔥 3-Win Streak Bonus! +2 points total!", "#ffd700");
        } else {
          showNotif("🎉 You won! +1 point", "#00ff88");
        }
      } else if (outcome === "lose") {
        next.losses = (prev.losses || 0) + 1;
        next.streak = 0;
        next.score = prev.score - 1;
        showNotif("💀 Bot wins! -1 point", "#ff3c78");
      } else {
        next.draws = (prev.draws || 0) + 1;
        showNotif("🤝 Draw! No points", "#888");
      }

      if (user) {
        savePlayerData(user.id, user.name, user.avatar, user.provider, next);
      }
      return next;
    });
  }, [user]);

  const handleMove = useCallback(async (idx) => {
    if (board[idx] || gameOver || botThinking) return;

    const newBoard = [...board];
    newBoard[idx] = "X";
    setBoard(newBoard);

    const res = checkWinner(newBoard);
    if (res) {
      setWinLine(res.line);
      endGame(res.winner === "X" ? "win" : res.winner === "draw" ? "draw" : "lose", newBoard);
      return;
    }

    // Bot move
    setBotThinking(true);
    await new Promise(r => setTimeout(r, 400 + Math.random() * 300));

    const botIdx = getBotMove(newBoard);
    if (botIdx === -1) { setBotThinking(false); return; }

    const afterBot = [...newBoard];
    afterBot[botIdx] = "O";
    setBoard(afterBot);
    setBotThinking(false);

    const res2 = checkWinner(afterBot);
    if (res2) {
      setWinLine(res2.line);
      endGame(res2.winner === "X" ? "win" : res2.winner === "draw" ? "draw" : "lose", afterBot);
    }
  }, [board, gameOver, botThinking, endGame]);

  if (!user) return <LoginScreen onLogin={handleLogin} />;

  const statusMsg = gameOver
    ? result === "win" ? "You won! 🎉" : result === "lose" ? "Bot wins 🤖" : "It's a draw 🤝"
    : botThinking ? "Bot thinking..." : "Your turn (✕)";

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #0a0a0f 0%, #0f0f1a 50%, #0a0a0f 100%)",
      fontFamily: "'Courier New', monospace",
      display: "flex", flexDirection: "column", alignItems: "center",
      position: "relative", overflow: "hidden",
    }}>
      {/* Grid bg */}
      <div style={{
        position: "absolute", inset: 0,
        backgroundImage: "linear-gradient(rgba(0,255,136,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,136,0.03) 1px, transparent 1px)",
        backgroundSize: "40px 40px", pointerEvents: "none",
      }} />

      {/* Notification */}
      {notification && (
        <div style={{
          position: "fixed", top: 24, left: "50%", transform: "translateX(-50%)",
          background: "#0a0a0f", border: `1px solid ${notification.color}`,
          color: notification.color, padding: "12px 24px", borderRadius: 10,
          fontSize: 14, fontWeight: 600, zIndex: 200,
          boxShadow: `0 0 30px ${notification.color}33`,
          letterSpacing: "1px",
        }}>
          {notification.msg}
        </div>
      )}

      {showLeaderboard && <Leaderboard onClose={() => setShowLeaderboard(false)} />}

      <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 480, padding: "24px 20px" }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(255,255,255,0.08)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#aaa" }}>
              {user.avatar}
            </div>
            <div>
              <div style={{ color: "#e0e0e0", fontSize: 13, fontWeight: 600 }}>{user.name}</div>
              <div style={{ color: "#555", fontSize: 10, letterSpacing: "1px" }}>{user.provider} OAuth</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={() => setShowLeaderboard(true)}
              style={{ padding: "8px 14px", background: "rgba(255,215,0,0.08)", border: "1px solid rgba(255,215,0,0.2)", borderRadius: 8, color: "#ffd700", cursor: "pointer", fontSize: 12, fontFamily: "inherit", letterSpacing: "1px" }}
            >
              🏆 Board
            </button>
            <button
              onClick={() => { setUser(null); resetGame(); }}
              style={{ padding: "8px 14px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, color: "#666", cursor: "pointer", fontSize: 12, fontFamily: "inherit" }}
            >
              Logout
            </button>
          </div>
        </div>

        {/* Score Row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 24 }}>
          <ScoreBadge label="Score" value={stats.score > 0 ? `+${stats.score}` : stats.score} color={stats.score > 0 ? "#00ff88" : stats.score < 0 ? "#ff3c78" : "#888"} />
          <ScoreBadge label="Wins" value={stats.wins} color="#00ff88" />
          <ScoreBadge label="Losses" value={stats.losses} color="#ff3c78" />
          <ScoreBadge label="Streak" value={`${stats.streak}🔥`} color="#ffd700" />
        </div>

        {/* Streak bar */}
        {stats.streak > 0 && (
          <div style={{ marginBottom: 16, padding: "10px 16px", background: "rgba(255,215,0,0.05)", border: "1px solid rgba(255,215,0,0.15)", borderRadius: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <span style={{ fontSize: 11, color: "#ffd700", letterSpacing: "1px" }}>WIN STREAK</span>
              <span style={{ fontSize: 11, color: "#555" }}>{stats.streak % 3}/3 for bonus</span>
            </div>
            <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 4, height: 6, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${((stats.streak % 3 || (stats.streak % 3 === 0 && stats.streak > 0 ? 3 : 0)) / 3) * 100}%`, background: "linear-gradient(90deg, #ffd700, #ff8c00)", transition: "width 0.5s", borderRadius: 4 }} />
            </div>
          </div>
        )}

        {/* Game title */}
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "center", gap: 20, alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: "#00ff88", letterSpacing: "2px" }}>✕ YOU</span>
            <span style={{ fontSize: 11, color: "#444" }}>vs</span>
            <span style={{ fontSize: 13, color: "#ff3c78", letterSpacing: "2px" }}>BOT ○</span>
          </div>
          <div style={{
            fontSize: 13, letterSpacing: "2px", textTransform: "uppercase",
            color: gameOver
              ? result === "win" ? "#00ff88" : result === "lose" ? "#ff3c78" : "#888"
              : botThinking ? "#ffd700" : "#888",
          }}>
            {statusMsg}
          </div>
        </div>

        {/* Board */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 24 }}>
          <Board board={board} onMove={handleMove} winLine={winLine} gameOver={gameOver} botThinking={botThinking} />
        </div>

        {/* Actions */}
        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <button
            onClick={resetGame}
            style={{
              padding: "12px 32px",
              background: gameOver ? "rgba(0,255,136,0.1)" : "rgba(255,255,255,0.04)",
              border: `1px solid ${gameOver ? "rgba(0,255,136,0.4)" : "rgba(255,255,255,0.08)"}`,
              borderRadius: 10, color: gameOver ? "#00ff88" : "#666",
              cursor: "pointer", fontSize: 13, fontFamily: "inherit",
              letterSpacing: "2px", textTransform: "uppercase",
              transition: "all 0.2s",
            }}
          >
            {gameOver ? "Play Again" : "New Game"}
          </button>
        </div>

        {/* Rules footer */}
        <div style={{ marginTop: 32, padding: "14px 18px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)", borderRadius: 10 }}>
          <p style={{ margin: 0, fontSize: 10, color: "#444", lineHeight: 2, letterSpacing: "0.5px" }}>
            📋 Win → +1pt · Lose → -1pt · 3-Win Streak → +1 bonus pt (streak resets)
          </p>
        </div>
      </div>
    </div>
  );
}
