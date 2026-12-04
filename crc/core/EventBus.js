export class EventBus {
  #listeners = new Map();
  #debug = false;

  constructor(options = {}) {
    this.#debug = Boolean(options.debug);
  }

  setDebug(enabled) {
    this.#debug = Boolean(enabled);
  }

  isDebug() {
    return this.#debug;
  }

  on(eventName, callback) {
    this.#assertEventName(eventName);
    this.#assertCallback(callback);

    return this.#subscribe(eventName, callback, false);
  }

  once(eventName, callback) {
    this.#assertEventName(eventName);
    this.#assertCallback(callback);

    return this.#subscribe(eventName, callback, true);
  }

  off(eventName, callback) {
    this.#assertEventName(eventName);

    if (typeof callback !== 'function') {
      return false;
    }

    const entries = this.#listeners.get(eventName);
    if (!entries || entries.length === 0) {
      return false;
    }

    const initialLength = entries.length;
    const remaining = entries.filter((entry) => entry.callback !== callback);

    if (remaining.length === initialLength) {
      return false;
    }

    if (remaining.length === 0) {
      this.#listeners.delete(eventName);
    } else {
      this.#listeners.set(eventName, remaining);
    }

    if (this.#debug) {
      console.debug(`[EventBus] Unsubscribed from "${eventName}"`);
    }

    return true;
  }

  emit(eventName, payload) {
    this.#assertEventName(eventName);

    const entries = this.#listeners.get(eventName);
    if (!entries || entries.length === 0) {
      if (this.#debug) {
        console.debug(`[EventBus] Emit "${eventName}" (0 listeners)`, payload);
      }
      return 0;
    }

    const snapshot = [...entries];
    const remaining = entries.filter((entry) => !entry.once);

    if (remaining.length === 0) {
      this.#listeners.delete(eventName);
    } else if (remaining.length !== entries.length) {
      this.#listeners.set(eventName, remaining);
    }

    if (this.#debug) {
      console.debug(
        `[EventBus] Emit "${eventName}" (${snapshot.length} listeners)`,
        payload
      );
    }

    let invokedCount = 0;

    for (const entry of snapshot) {
      try {
        entry.callback(payload);
        invokedCount += 1;
      } catch (error) {
        console.error(
          `[EventBus] Error in listener for "${eventName}":`,
          error
        );
      }
    }

    return invokedCount;
  }

  clear(eventName) {
    this.#assertEventName(eventName);

    const existed = this.#listeners.delete(eventName);

    if (this.#debug && existed) {
      console.debug(`[EventBus] Cleared listeners for "${eventName}"`);
    }

    return existed;
  }

  clearAll() {
    this.#listeners.clear();

    if (this.#debug) {
      console.debug('[EventBus] Cleared all listeners');
    }
  }

  getListenerCount(eventName) {
    this.#assertEventName(eventName);
    const entries = this.#listeners.get(eventName);
    return entries ? entries.length : 0;
  }

  #subscribe(eventName, callback, once) {
    let entries = this.#listeners.get(eventName);
    if (!entries) {
      entries = [];
      this.#listeners.set(eventName, entries);
    }

    entries.push({ callback, once });

    if (this.#debug) {
      console.debug(
        `[EventBus] Subscribed${once ? ' (once)' : ''} to "${eventName}"`
      );
    }

    return () => {
      this.off(eventName, callback);
    };
  }

  #assertEventName(eventName) {
    if (typeof eventName !== 'string' || eventName.trim().length === 0) {
      throw new TypeError('EventBus: eventName must be a non-empty string.');
    }
  }

  #assertCallback(callback) {
    if (typeof callback !== 'function') {
      throw new TypeError('EventBus: callback must be a function.');
    }
  }
}

export default EventBus;
