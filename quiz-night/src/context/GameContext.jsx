import { createContext, useContext, useReducer } from 'react';

const GameContext = createContext(null);

const initialState = {
  gameId: null,
  roomCode: null,
  playerId: null,
  isAdmin: false,
  nickname: '',
  questions: [],
  currentQ: 0,
  myAnswer: -1,
  questionEndsAt: 0,
  players: {},
  prevRanks: {},
  status: null,
};

function gameReducer(state, action) {
  switch (action.type) {
    case 'SET_GAME':
      return { ...state, gameId: action.gameId, roomCode: action.roomCode, questions: action.questions, status: action.status || 'lobby' };
    case 'SET_PLAYER':
      return { ...state, playerId: action.playerId, isAdmin: action.isAdmin, nickname: action.nickname };
    case 'SET_PLAYERS':
      return { ...state, players: action.players };
    case 'SET_STATUS':
      return { ...state, status: action.status };
    case 'SET_ANSWER':
      return { ...state, myAnswer: action.answer };
    case 'SET_QUESTION':
      return {
        ...state,
        currentQ: action.currentQ,
        questions: action.questions || state.questions,
        questionEndsAt: action.questionEndsAt,
        myAnswer: -1,
      };
    case 'SET_PREV_RANKS':
      return { ...state, prevRanks: action.prevRanks };
    case 'RESET':
      return { ...initialState };
    default:
      return state;
  }
}

export function GameProvider({ children }) {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  return (
    <GameContext.Provider value={{ state, dispatch }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}
