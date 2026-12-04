export class GameLoop {
  #targetFps;
  #frameDurationMs;
  #maxDeltaTime;
  #pauseOnHidden;
  #onUpdate;
  #onRender;
  #getContext;

  #rafId = null;
  #isRunning = false;
  #isPaused = false;
  #wasPausedByVisibility = false;
  #lastTimestamp = 0;
  #accumulatorMs = 0;

  #updateSystems = new Set();
  #renderSystems = new Set();

  #boundFrame = null;
  #boundVisibilityChange = null;

  constructor(options = {}) {
    const {
      targetFps = 60,
      maxDeltaTime = 0.05,
      pauseOnHidden = true,
      onUpdate = null,
      onRender = null,
      getContext = null,
    } = options;

    this.#targetFps = Math.max(1, Number(targetFps) || 60);
    this.#frameDurationMs = 1000 / this.#targetFps;
    this.#maxDeltaTime = Math.max(0.001, Number(maxDeltaTime) || 0.05);
    this.#pauseOnHidden = Boolean(pauseOnHidden);
    this.#onUpdate = typeof onUpdate === 'function' ? onUpdate : null;
    this.#onRender = typeof onRender === 'function' ? onRender : null;
    this.#getContext = typeof getContext === 'function' ? getContext : null;

    this.#boundFrame = (timestamp) => this.#tick(timestamp);
    this.#boundVisibilityChange = () => this.#handleVisibilityChange();
  }

  start() {
    if (this.#isRunning) {
      return;
    }

    this.#cancelScheduledFrame();
    this.#isRunning = true;
    this.#isPaused = false;
    this.#wasPausedByVisibility = false;
    this.#lastTimestamp = 0;
    this.#accumulatorMs = 0;

    this.#attachVisibilityListener();

    if (
      this.#pauseOnHidden &&
      typeof document !== 'undefined' &&
      document.hidden
    ) {
      this.#isPaused = true;
      this.#wasPausedByVisibility = true;
      return;
    }

    this.#scheduleNextFrame();
  }

  stop() {
    if (!this.#isRunning && this.#rafId === null) {
      return;
    }

    this.#isRunning = false;
    this.#isPaused = false;
    this.#wasPausedByVisibility = false;
    this.#lastTimestamp = 0;
    this.#accumulatorMs = 0;

    this.#cancelScheduledFrame();
    this.#detachVisibilityListener();
  }

  pause() {
    if (!this.#isRunning || this.#isPaused) {
      return;
    }

    this.#isPaused = true;
    this.#wasPausedByVisibility = false;
    this.#cancelScheduledFrame();
  }

  resume() {
    if (!this.#isRunning || !this.#isPaused) {
      return;
    }

    this.#isPaused = false;
    this.#wasPausedByVisibility = false;
    this.#lastTimestamp = 0;
    this.#accumulatorMs = 0;
    this.#scheduleNextFrame();
  }

  isRunning() {
    return this.#isRunning;
  }

  isPaused() {
    return this.#isPaused;
  }

  addUpdateSystem(callback) {
    if (typeof callback !== 'function') {
      throw new TypeError('GameLoop: update system must be a function.');
    }

    this.#updateSystems.add(callback);
    return () => {
      this.#updateSystems.delete(callback);
    };
  }

  addRenderSystem(callback) {
    if (typeof callback !== 'function') {
      throw new TypeError('GameLoop: render system must be a function.');
    }

    this.#renderSystems.add(callback);
    return () => {
      this.#renderSystems.delete(callback);
    };
  }

  update(deltaTime) {
    if (this.#onUpdate) {
      this.#onUpdate(deltaTime);
    }

    for (const systemUpdate of this.#updateSystems) {
      systemUpdate(deltaTime);
    }
  }

  render(context) {
    if (!context) {
      return;
    }

    if (this.#onRender) {
      this.#onRender(context);
    }

    for (const systemRender of this.#renderSystems) {
      systemRender(context);
    }
  }

  #tick(timestamp) {
    this.#rafId = null;

    if (!this.#isRunning || this.#isPaused) {
      return;
    }

    if (this.#lastTimestamp === 0) {
      this.#lastTimestamp = timestamp;
      this.update(0);
      this.render(this.#resolveContext());
      this.#scheduleNextFrame();
      return;
    }

    const elapsedMs = Math.max(0, timestamp - this.#lastTimestamp);
    this.#lastTimestamp = timestamp;
    this.#accumulatorMs += elapsedMs;

    // Frame pacing toward target FPS (60 FPS) without parallel loops.
    const frameToleranceMs = 0.5;
    if (this.#accumulatorMs + frameToleranceMs >= this.#frameDurationMs) {
      const rawDeltaSeconds = this.#accumulatorMs / 1000;
      const clampedDelta = Math.min(rawDeltaSeconds, this.#maxDeltaTime);
      this.#accumulatorMs = 0;

      this.update(clampedDelta);
      this.render(this.#resolveContext());
    }

    if (this.#isRunning && !this.#isPaused) {
      this.#scheduleNextFrame();
    }
  }

  #resolveContext() {
    return this.#getContext ? this.#getContext() : null;
  }

  #scheduleNextFrame() {
    if (this.#rafId !== null || !this.#isRunning || this.#isPaused) {
      return;
    }

    this.#rafId = requestAnimationFrame(this.#boundFrame);
  }

  #cancelScheduledFrame() {
    if (this.#rafId !== null) {
      cancelAnimationFrame(this.#rafId);
      this.#rafId = null;
    }
  }

  #attachVisibilityListener() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.#boundVisibilityChange);
    }
  }

  #detachVisibilityListener() {
    if (typeof document !== 'undefined') {
      document.removeEventListener(
        'visibilitychange',
        this.#boundVisibilityChange
      );
    }
  }

  #handleVisibilityChange() {
    if (!this.#pauseOnHidden || !this.#isRunning || typeof document === 'undefined') {
      return;
    }

    if (document.hidden) {
      if (!this.#isPaused) {
        this.#isPaused = true;
        this.#wasPausedByVisibility = true;
        this.#cancelScheduledFrame();
      }
    } else if (this.#wasPausedByVisibility) {
      this.#wasPausedByVisibility = false;
      this.#isPaused = false;
      this.#lastTimestamp = 0;
      this.#accumulatorMs = 0;
      this.#scheduleNextFrame();
    }
  }
}

export default GameLoop;
