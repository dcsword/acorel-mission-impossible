import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import useLobby from '../../hooks/useLobby';
import * as api from '../../services/supabaseService';
import './LobbyScreen.css';

export default function LobbyScreen() {
  const { state } = useLobby();
  const navigate = useNavigate();

  useEffect(() => {
    if (!state.gameId) navigate('/');
  }, [state.gameId]);

  const playerEntries = Object.entries(state.players);

  async function handleStart() {
    try {
      await api.startGame(state.gameId);
    } catch (e) {
      alert(e.message || 'Failed to start game');
    }
  }

  return (
    <div className="lobby-screen">
      <div className="room-code-display">
        <div className="label">Room Code</div>
        <div className="code fredoka">{state.roomCode}</div>
      </div>

      <div className="lobby-players">
        <h3>Players ({playerEntries.length})</h3>
        <div className="player-chips">
          {playerEntries.map(([id, pl]) => (
            <div key={id} className={`player-chip${pl.is_admin ? ' admin' : ''}`}>
              {pl.nickname}{pl.is_admin ? ' \u2B50' : ''}
            </div>
          ))}
        </div>
      </div>

      {state.isAdmin ? (
        <button className="btn btn-primary" onClick={handleStart}>Start Game</button>
      ) : (
        <div className="lobby-waiting">Waiting for host to start...</div>
      )}
    </div>
  );
}
