import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { GameProvider, useGame } from './context/GameContext';
import { fetchGame, fetchPlayers } from './services/supabaseService';
import HomeScreen from './pages/HomeScreen/HomeScreen';
import LobbyScreen from './pages/LobbyScreen/LobbyScreen';
import GameScreen from './pages/GameScreen/GameScreen';
import LeaderboardBreak from './pages/LeaderboardBreak/LeaderboardBreak';
import FinalScreen from './pages/FinalScreen/FinalScreen';

function SessionRecovery({ children }) {
  const { dispatch } = useGame();
  const navigate = useNavigate();

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('quiz_session');
      if (!raw) return;
      const session = JSON.parse(raw);
      if (!session.gameId || !session.playerId) return;

      fetchGame(session.gameId).then(game => {
        if (!game) return;

        // Verify player still exists
        fetchPlayers(game.id).then(players => {
          const player = players.find(p => p.id === session.playerId);
          if (!player) {
            sessionStorage.removeItem('quiz_session');
            return;
          }

          dispatch({
            type: 'SET_GAME',
            gameId: game.id,
            roomCode: game.room_code,
            questions: game.questions,
            status: game.status,
          });
          dispatch({
            type: 'SET_PLAYER',
            playerId: player.id,
            isAdmin: player.is_admin,
            nickname: player.nickname,
          });

          const playersMap = {};
          players.forEach(p => { playersMap[p.id] = p; });
          dispatch({ type: 'SET_PLAYERS', players: playersMap });

          // Navigate to correct screen based on game status
          const statusRoutes = {
            lobby: '/lobby',
            question: '/game',
            reveal: '/game',
            leaderboard: '/leaderboard-break',
            finished: '/final',
          };
          const route = statusRoutes[game.status];
          if (route) navigate(route);
        });
      }).catch(() => {
        sessionStorage.removeItem('quiz_session');
      });
    } catch {
      // Ignore parse errors
    }
  }, []);

  return children;
}

export default function App() {
  return (
    <GameProvider>
      <BrowserRouter>
        <SessionRecovery>
          <Routes>
            <Route path="/" element={<HomeScreen />} />
            <Route path="/lobby" element={<LobbyScreen />} />
            <Route path="/game" element={<GameScreen />} />
            <Route path="/leaderboard-break" element={<LeaderboardBreak />} />
            <Route path="/final" element={<FinalScreen />} />
          </Routes>
        </SessionRecovery>
      </BrowserRouter>
    </GameProvider>
  );
}
