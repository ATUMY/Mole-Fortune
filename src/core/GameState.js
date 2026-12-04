export const GameState = Object.freeze({
  BOOT: 'BOOT',
  LOADING: 'LOADING',
  MAIN_MENU: 'MAIN_MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  DIALOGUE: 'DIALOGUE',
  MODAL: 'MODAL',
  DAY_REPORT: 'DAY_REPORT',
  ENDING: 'ENDING',
  ERROR: 'ERROR',
});

const VALID_STATE_SET = new Set(Object.values(GameState));

export function isValidGameState(state) {
  return VALID_STATE_SET.has(state);
}

export const DEFAULT_STATE_TRANSITIONS = Object.freeze({
  [GameState.BOOT]: Object.freeze([GameState.LOADING, GameState.ERROR]),
  [GameState.LOADING]: Object.freeze([
    GameState.MAIN_MENU,
    GameState.PLAYING,
    GameState.ERROR,
  ]),
  [GameState.MAIN_MENU]: Object.freeze([
    GameState.PLAYING,
    GameState.MODAL,
    GameState.LOADING,
    GameState.ERROR,
  ]),
  [GameState.PLAYING]: Object.freeze([
    GameState.PAUSED,
    GameState.DIALOGUE,
    GameState.MODAL,
    GameState.DAY_REPORT,
    GameState.ENDING,
    GameState.MAIN_MENU,
    GameState.ERROR,
  ]),
  [GameState.PAUSED]: Object.freeze([
    GameState.PLAYING,
    GameState.MODAL,
    GameState.MAIN_MENU,
    GameState.ERROR,
  ]),
  [GameState.DIALOGUE]: Object.freeze([
    GameState.PLAYING,
    GameState.PAUSED,
    GameState.MODAL,
    GameState.DAY_REPORT,
    GameState.ENDING,
    GameState.ERROR,
  ]),
  [GameState.MODAL]: Object.freeze([
    GameState.MAIN_MENU,
    GameState.PLAYING,
    GameState.PAUSED,
    GameState.DIALOGUE,
    GameState.DAY_REPORT,
    GameState.ERROR,
  ]),
  [GameState.DAY_REPORT]: Object.freeze([
    GameState.PLAYING,
    GameState.MAIN_MENU,
    GameState.ENDING,
    GameState.MODAL,
    GameState.ERROR,
  ]),
  [GameState.ENDING]: Object.freeze([
    GameState.MAIN_MENU,
    GameState.LOADING,
    GameState.PLAYING,
    GameState.ERROR,
  ]),
  [GameState.ERROR]: Object.freeze([
    GameState.BOOT,
    GameState.LOADING,
    GameState.MAIN_MENU,
  ]),
});

export default GameState;
