import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import * as api from '../../services/supabaseService';
import './HomeScreen.css';

export default function HomeScreen() {
  const [formMode, setFormMode] = useState('buttons');
  const [nickname, setNickname] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { dispatch } = useGame();
  const joinNickRef = useRef(null);

  async function handleCreate() {
    if (!nickname.trim()) return alert('Please enter your nickname');
    setLoading(true);
    try {
      const { game, player, questions } = await api.createGame(nickname.trim());
      dispatch({ type: 'SET_GAME', gameId: game.id, roomCode: game.room_code, questions });
      dispatch({ type: 'SET_PLAYER', playerId: player.id, isAdmin: true, nickname: nickname.trim() });
      sessionStorage.setItem('quiz_session', JSON.stringify({
        gameId: game.id, playerId: player.id, roomCode: game.room_code, isAdmin: true, nickname: nickname.trim(),
      }));
      navigate('/lobby');
    } catch (e) {
      alert(e.message || 'Failed to create game');
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin() {
    if (!roomCode.trim() || !nickname.trim()) return alert('Please enter room code and nickname');
    setLoading(true);
    try {
      const { game, player } = await api.joinGame(roomCode.trim(), nickname.trim());
      dispatch({ type: 'SET_GAME', gameId: game.id, roomCode: game.room_code, questions: game.questions });
      dispatch({ type: 'SET_PLAYER', playerId: player.id, isAdmin: false, nickname: nickname.trim() });
      sessionStorage.setItem('quiz_session', JSON.stringify({
        gameId: game.id, playerId: player.id, roomCode: game.room_code, isAdmin: false, nickname: nickname.trim(),
      }));
      navigate('/lobby');
    } catch (e) {
      alert(e.message || 'Failed to join game');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="home-screen">
      <div className="home-logo fredoka">
        Quiz Night
        <span>Team Catch-Up Edition</span>
      </div>

      {formMode === 'buttons' && (
        <div className="home-actions">
          <button className="btn btn-primary" onClick={() => setFormMode('create')}>Create Game</button>
          <div className="home-or">or</div>
          <button className="btn btn-secondary" onClick={() => setFormMode('join')}>Join Game</button>
        </div>
      )}

      {formMode === 'create' && (
        <div className="join-form">
          <input
            type="text"
            placeholder="Your Nickname"
            maxLength={16}
            value={nickname}
            onChange={e => setNickname(e.target.value)}
            onKeyUp={e => e.key === 'Enter' && handleCreate()}
          />
          <button className="btn btn-primary" onClick={handleCreate} disabled={loading}>
            {loading ? 'Creating...' : 'Create Room'}
          </button>
          <button className="btn btn-secondary" onClick={() => setFormMode('buttons')}>Back</button>
        </div>
      )}

      {formMode === 'join' && (
        <div className="join-form">
          <input
            type="text"
            placeholder="Room Code"
            maxLength={6}
            style={{ textAlign: 'center', fontSize: '1.4rem', letterSpacing: '4px', textTransform: 'uppercase' }}
            value={roomCode}
            onChange={e => setRoomCode(e.target.value.toUpperCase())}
            onKeyUp={e => { if (e.key === 'Enter') joinNickRef.current?.focus(); }}
          />
          <input
            ref={joinNickRef}
            type="text"
            placeholder="Your Nickname"
            maxLength={16}
            value={nickname}
            onChange={e => setNickname(e.target.value)}
            onKeyUp={e => e.key === 'Enter' && handleJoin()}
          />
          <button className="btn btn-primary" onClick={handleJoin} disabled={loading}>
            {loading ? 'Joining...' : 'Join'}
          </button>
          <button className="btn btn-secondary" onClick={() => setFormMode('buttons')}>Back</button>
        </div>
      )}
    </div>
  );
}
