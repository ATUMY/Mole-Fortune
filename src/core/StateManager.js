import {
  DEFAULT_STATE_TRANSITIONS,
  GameState,
  isValidGameState,
} from './GameState.js';

export class StateManager {
  #currentState;
  #previousState = null;
  #eventBus;
  #transitionRules = new Map();
  #debug = false;

  constructor(options = {}) {
    const {
      eventBus = null,
      initialState = GameState.BOOT,
      transitionRules = DEFAULT_STATE_TRANSITIONS,
      debug = false,
    } = options;

    if (!isValidGameState(initialState)) {
      throw new Error(`StateManager: invalid initial state "${initialState}".`);
    }

    this.#eventBus = eventBus;
    this.#currentState = initialState;
    this.#debug = Boolean(debug);

    this.#loadTransitionRules(transitionRules);
  }

  getState() {
    return this.#currentState;
  }

  getPreviousState() {
    return this.#previousState;
  }

  isState(state) {
    return this.#currentState === state;
  }

  canTransition(nextState) {
    if (!isValidGameState(nextState)) {
      return false;
    }

    if (nextState === this.#currentState) {
      return false;
    }

    const allowedTargets = this.#transitionRules.get(this.#currentState);
    if (!allowedTargets) {
      return false;
    }

    return allowedTargets.has(nextState);
  }

  setState(nextState, metadata = null) {
    if (!isValidGameState(nextState)) {
      throw new Error(`StateManager: unknown state "${nextState}".`);
    }

    if (nextState === this.#currentState) {
      return false;
    }

    if (!this.canTransition(nextState)) {
      if (this.#debug) {
        console.warn(
          `[StateManager] Blocked transition: "${this.#currentState}" -> "${nextState}"`
        );
      }
      return false;
    }

    const previousState = this.#currentState;
    this.#previousState = previousState;
    this.#currentState = nextState;

    if (this.#debug) {
      console.debug(
        `[StateManager] Transition: "${previousState}" -> "${nextState}"`,
        metadata
      );
    }

    if (this.#eventBus) {
      this.#eventBus.emit('state:change', {
        previousState,
        currentState: nextState,
        metadata,
      });
    }

    return true;
  }

  registerTransition(fromState, toState) {
    if (!isValidGameState(fromState) || !isValidGameState(toState)) {
      throw new Error(
        `StateManager: invalid transition registration "${fromState}" -> "${toState}".`
      );
    }

    let targets = this.#transitionRules.get(fromState);
    if (!targets) {
      targets = new Set();
      this.#transitionRules.set(fromState, targets);
    }

    targets.add(toState);
  }

  unregisterTransition(fromState, toState) {
    const targets = this.#transitionRules.get(fromState);
    if (!targets) {
      return false;
    }

    return targets.delete(toState);
  }

  #loadTransitionRules(rules) {
    this.#transitionRules.clear();

    if (!rules || typeof rules !== 'object') {
      return;
    }

    for (const [fromState, toStates] of Object.entries(rules)) {
      if (!isValidGameState(fromState) || !Array.isArray(toStates)) {
        continue;
      }

      const targetSet = new Set();
      for (const toState of toStates) {
        if (isValidGameState(toState)) {
          targetSet.add(toState);
        }
      }

      this.#transitionRules.set(fromState, targetSet);
    }
  }
}

export default StateManager;
