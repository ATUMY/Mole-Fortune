import { Config } from './Config.js';
import { EventBus } from './EventBus.js';
import { GameLoop } from './GameLoop.js';
import { GameState } from './GameState.js';
import { StateManager } from './StateManager.js';

export class Game {
  #config;
  #canvas = null;
  #container = null;
  #context = null;
  #eventBus = null;
  #stateManager = null;
  #gameLoop = null;
  #systems = new Map();

  #viewport = {
    width: 0,
    height: 0,
    dpr: 1,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    isLandscape: true,
  };

  #elapsedTime = 0;
  #isInitialized = false;
  #resizeObserver = null;
  #boundResize = null;

  constructor(options = {}) {
    const {
      config = Config,
      canvas = null,
      container = null,
    } = options;

    this.#config = config;
    this.#canvas = canvas;
    this.#container = container;
    this.#boundResize = () => this.resize();
  }

  init() {
    if (this.#isInitialized) {
      return this;
    }

    this.#eventBus = new EventBus({
      debug: this.#config.debug.logEvents,
    });

    this.#stateManager = new StateManager({
      eventBus: this.#eventBus,
      initialState: GameState.BOOT,
      debug: this.#config.debug.logStateChanges,
    });

    this.#resolveDomTargets();
    this.#initializeContext();

    this.#stateManager.setState(GameState.LOADING, { reason: 'core:init' });

    this.#gameLoop = new GameLoop({
      targetFps: this.#config.loop.targetFps,
      maxDeltaTime: this.#config.loop.maxDeltaTime,
      pauseOnHidden: this.#config.loop.pauseOnHidden,
      onUpdate: (deltaTime) => this.update(deltaTime),
      onRender: (context) => this.render(context),
      getContext: () => this.#context,
    });

    this.#attachResizeHandlers();
    this.resize();

    this.#stateManager.setState(GameState.MAIN_MENU, {
      reason: 'prototype:ready',
    });

    this.#isInitialized = true;
    this.#eventBus.emit('game:initialized', {
      viewport: { ...this.#viewport },
    });

    return this;
  }

  start() {
    if (!this.#isInitialized) {
      this.init();
    }

    this.#gameLoop.start();
    this.#eventBus.emit('game:started', {
      state: this.#stateManager.getState(),
    });
  }

  stop() {
    if (!this.#isInitialized) {
      return;
    }

    this.#gameLoop.stop();
    this.#detachResizeHandlers();

    for (const system of this.#systems.values()) {
      if (typeof system.destroy === 'function') {
        system.destroy();
      }
    }
    this.#systems.clear();

    this.#eventBus.emit('game:stopped', null);
    this.#eventBus.clearAll();
    this.#isInitialized = false;
  }

  resize() {
    if (!this.#canvas || !this.#context) {
      return;
    }

    const host = this.#container || this.#canvas.parentElement || document.documentElement;
    const rect = host.getBoundingClientRect();

    const cssWidth = Math.max(
      this.#config.viewport.minWidth,
      Math.round(rect.width || window.innerWidth)
    );
    const cssHeight = Math.max(
      this.#config.viewport.minHeight,
      Math.round(rect.height || window.innerHeight)
    );

    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const dpr = Math.min(rawDpr, this.#config.canvas.maxDevicePixelRatio);

    const pixelWidth = Math.max(1, Math.round(cssWidth * dpr));
    const pixelHeight = Math.max(1, Math.round(cssHeight * dpr));

    if (this.#canvas.width !== pixelWidth || this.#canvas.height !== pixelHeight) {
      this.#canvas.width = pixelWidth;
      this.#canvas.height = pixelHeight;
    }

    const { baseWidth, baseHeight } = this.#config.viewport;
    const scale = Math.min(cssWidth / baseWidth, cssHeight / baseHeight);
    const offsetX = (cssWidth - baseWidth * scale) / 2;
    const offsetY = (cssHeight - baseHeight * scale) / 2;

    this.#viewport = {
      width: cssWidth,
      height: cssHeight,
      dpr,
      scale,
      offsetX,
      offsetY,
      isLandscape: cssWidth >= cssHeight,
    };

    this.#context.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.#context.imageSmoothingEnabled = this.#config.canvas.imageSmoothingEnabled;
    if (this.#config.canvas.imageSmoothingQuality) {
      this.#context.imageSmoothingQuality = this.#config.canvas.imageSmoothingQuality;
    }

    if (this.#eventBus) {
      this.#eventBus.emit('viewport:resize', { ...this.#viewport });
    }
  }

  update(deltaTime) {
    this.#elapsedTime += deltaTime;

    for (const system of this.#systems.values()) {
      if (typeof system.update === 'function') {
        system.update(deltaTime);
      }
    }
  }

  render(context) {
    if (!context) {
      return;
    }

    const { width, height, dpr, scale, offsetX, offsetY } = this.#viewport;
    const { baseWidth, baseHeight } = this.#config.viewport;

    context.save();
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.#renderBackground(context, width, height);

    context.save();
    context.translate(offsetX, offsetY);
    context.scale(scale, scale);

    this.#renderPrototypeScreen(context, baseWidth, baseHeight);

    for (const system of this.#systems.values()) {
      if (typeof system.render === 'function') {
        system.render(context, {
          baseWidth,
          baseHeight,
          viewport: this.#viewport,
        });
      }
    }

    context.restore();
    context.restore();
  }

  registerSystem(name, system) {
    if (typeof name !== 'string' || name.trim().length === 0) {
      throw new TypeError('Game: system name must be a non-empty string.');
    }

    if (!system || typeof system !== 'object') {
      throw new TypeError('Game: system must be an object.');
    }

    this.#systems.set(name, system);

    if (typeof system.init === 'function') {
      system.init({
        config: this.#config,
        eventBus: this.#eventBus,
        stateManager: this.#stateManager,
        gameLoop: this.#gameLoop,
      });
    }

    return system;
  }

  getEventBus() {
    return this.#eventBus;
  }

  getStateManager() {
    return this.#stateManager;
  }

  getGameLoop() {
    return this.#gameLoop;
  }

  getViewport() {
    return { ...this.#viewport };
  }

  #resolveDomTargets() {
    if (!this.#canvas && typeof document !== 'undefined') {
      this.#canvas = document.querySelector(this.#config.canvas.selector);
    }

    if (!(this.#canvas instanceof HTMLCanvasElement)) {
      throw new Error(
        `Game: canvas element "${this.#config.canvas.selector}" was not found.`
      );
    }

    if (!this.#container && typeof document !== 'undefined') {
      this.#container =
        document.querySelector(this.#config.canvas.containerSelector) ||
        this.#canvas.parentElement;
    }
  }

  #initializeContext() {
    const context = this.#canvas.getContext('2d', {
      alpha: this.#config.canvas.alpha,
      desynchronized: this.#config.canvas.desynchronized,
    });

    if (!context) {
      this.#stateManager.setState(GameState.ERROR, {
        reason: 'canvas:2d-context-unavailable',
      });
      throw new Error('Game: unable to acquire 2D rendering context.');
    }

    this.#context = context;
  }

  #attachResizeHandlers() {
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.#boundResize);
      window.addEventListener('orientationchange', this.#boundResize);
    }

    if (typeof ResizeObserver !== 'undefined' && this.#container) {
      this.#resizeObserver = new ResizeObserver(() => this.resize());
      this.#resizeObserver.observe(this.#container);
    }
  }

  #detachResizeHandlers() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.#boundResize);
      window.removeEventListener('orientationchange', this.#boundResize);
    }

    if (this.#resizeObserver) {
      this.#resizeObserver.disconnect();
      this.#resizeObserver = null;
    }
  }

  #renderBackground(context, width, height) {
    const { palette } = this.#config;

    const bgGradient = context.createLinearGradient(0, 0, 0, height);
    bgGradient.addColorStop(0, palette.bgDeep);
    bgGradient.addColorStop(0.52, palette.bgMid);
    bgGradient.addColorStop(1, palette.bgDeep);

    context.fillStyle = bgGradient;
    context.fillRect(0, 0, width, height);

    const pulse = 0.92 + Math.sin(this.#elapsedTime * 0.9) * 0.08;
    const glowRadius = Math.max(width, height) * 0.52 * pulse;
    const radialGlow = context.createRadialGradient(
      width * 0.5,
      height * 0.48,
      0,
      width * 0.5,
      height * 0.48,
      glowRadius
    );
    radialGlow.addColorStop(0, palette.glowCenter);
    radialGlow.addColorStop(1, 'rgba(8, 21, 15, 0)');

    context.fillStyle = radialGlow;
    context.fillRect(0, 0, width, height);
  }

  #renderPrototypeScreen(context, baseWidth, baseHeight) {
    const { app, palette } = this.#config;
    const centerX = baseWidth / 2;
    const centerY = baseHeight / 2;

    // Subtle organic contour arcs to evoke natural depth without characters or gameplay elements.
    context.save();
    context.strokeStyle = palette.contourStroke;
    context.lineWidth = 1.5;

    const drift = Math.sin(this.#elapsedTime * 0.65) * 6;
    const radii = [210, 310, 420];
    for (let i = 0; i < radii.length; i += 1) {
      const r = radii[i] + drift * (i === 1 ? -0.6 : 0.4);
      context.beginPath();
      context.ellipse(centerX, centerY, r * 1.45, r * 0.72, 0, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();

    // Minimal hairline frame inside the logical landscape canvas.
    const margin = 36;
    context.save();
    context.strokeStyle = palette.frameStroke;
    context.lineWidth = 1;
    context.strokeRect(
      margin,
      margin,
      baseWidth - margin * 2,
      baseHeight - margin * 2
    );
    context.restore();

    // Main title: Mole & Fortune
    context.save();
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    context.fillStyle = palette.titleText;
    context.font = '600 76px Georgia, "Times New Roman", serif';
    context.shadowColor = 'rgba(0, 0, 0, 0.45)';
    context.shadowBlur = 18;
    context.shadowOffsetY = 4;
    context.fillText(app.name, centerX, centerY - 22);

    // Thin natural divider line
    context.shadowColor = 'transparent';
    context.shadowBlur = 0;
    context.shadowOffsetY = 0;
    context.strokeStyle = palette.accentLine;
    context.globalAlpha = 0.55;
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(centerX - 88, centerY + 26);
    context.lineTo(centerX + 88, centerY + 26);
    context.stroke();

    // Subtitle: Prototype
    context.globalAlpha = 1;
    context.fillStyle = palette.subtitleText;
    context.font =
      '500 22px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    context.fillText(app.subtitle, centerX, centerY + 58);

    context.restore();
  }
}

export default Game;
