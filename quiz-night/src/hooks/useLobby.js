import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import { subscribePlayers, subscribeGame, trackPresence, fetchPlayers, unsubscribe } from '../services/supabaseService';

export default function useLobby() {
  const { state, dispatch } = useGame();
  const navigate = useNavigate();
  const channelsRef = useRef([]);

  useEffect(() => {
    if (!state.gameId) return;

    // Builds a players map, filtering out offline players
    function buildPlayersMap(players) {
      const playersMap = {};
      players.filter(p => p.is_online !== false).forEach(p => { playersMap[p.id] = p; });
      return playersMap;
    }

    // Initial player fetch
    fetchPlayers(state.gameId).then(players => {
      dispatch({ type: 'SET_PLAYERS', players: buildPlayersMap(players) });
    });

    // Subscribe to player changes
    const playerChannel = subscribePlayers(state.gameId, (payload) => {
      fetchPlayers(state.gameId).then(players => {
        dispatch({ type: 'SET_PLAYERS', players: buildPlayersMap(players) });
      });
    });

    // Subscribe to game changes
    const gameChannel = subscribeGame(state.gameId, (payload) => {
      const newStatus = payload.new?.status;
      if (newStatus && newStatus !== state.status) {
        dispatch({ type: 'SET_STATUS', status: newStatus });
        if (newStatus === 'question') navigate('/game');
        if (newStatus === 'leaderboard') navigate('/leaderboard-break');
        if (newStatus === 'finished') navigate('/final');
      }
    });

    // Track presence
    const presenceChannel = trackPresence(state.gameId, state.playerId);

    channelsRef.current = [playerChannel, gameChannel, presenceChannel];

    return () => {
      channelsRef.current.forEach(ch => unsubscribe(ch));
      channelsRef.current = [];
    };
  }, [state.gameId]);

  return { state, dispatch };
}
