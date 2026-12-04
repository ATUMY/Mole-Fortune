import { Config } from './Config.js';
import { EventBus } from './EventBus.js';
import { GameLoop } from './GameLoop.js';
import { GameState } from './GameState.js';
import { StateManager } from './StateManager.js';
import { Camera2D } from '../rendering/Camera2D.js';
import { CanvasRenderer } from '../rendering/CanvasRenderer.js';
import { World } from '../world/World.js';

export class Game {
  #config;
  #canvas = null;
  #container = null;
  #context = null;
  #eventBus = null;
  #stateManager = null;
  #gameLoop = null;
  #world = null;
  #camera = null;
  #renderer = null;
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
  #hasInitialCameraPosition = false;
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

    this.#world = new World({
      seed: this.#config.DEFAULT_WORLD_SEED,
      tileSize: this.#config.TILE_SIZE,
      chunkSize: this.#config.CHUNK_SIZE,
      generationSettings: this.#config.WORLD_GENERATION_SETTINGS,
    });
    this.#world.init();

    this.#camera = new Camera2D({
      x: 0,
      y: 0,
      zoom: this.#config.CAMERA_DEFAULT_ZOOM,
      minZoom: this.#config.CAMERA_MIN_ZOOM,
      maxZoom: this.#config.CAMERA_MAX_ZOOM,
      viewportWidth: this.#config.viewport.baseWidth,
      viewportHeight: this.#config.viewport.baseHeight,
    });

    this.#renderer = new CanvasRenderer(this.#canvas, {
      config: this.#config,
      context: this.#context,
    });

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
    this.#positionCameraForInitialView();

    this.#stateManager.setState(GameState.PLAYING, {
      reason: 'world:ready',
      seed: this.#world.getSeed(),
    });

    this.#isInitialized = true;
    this.#eventBus.emit('game:initialized', {
      viewport: { ...this.#viewport },
      world: this.#world.getWorldInfo(),
    });

    return this;
  }

  start() {
    if (!this.#isInitialized) {
      this.init();
    }

    this.render(this.#context);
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

    if (this.#renderer) {
      this.#renderer.destroy();
    }

    this.#eventBus.emit('game:stopped', null);
    this.#eventBus.clearAll();
    this.#isInitialized = false;
  }

  resize() {
    if (!this.#canvas || !this.#context) {
      return;
    }

    const host =
      this.#container || this.#canvas.parentElement || document.documentElement;
    const rect = host.getBoundingClientRect();

    const cssWidth = Math.max(
      this.#config.viewport.minWidth,
      Math.round(rect.width || window.innerWidth)
    );
    const cssHeight = Math.max(
      this.#config.viewport.minHeight,
      Math.round(rect.height || window.innerHeight)
    );

    const rawDpr =
      typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const dpr = Math.min(rawDpr, this.#config.canvas.maxDevicePixelRatio);

    if (this.#renderer) {
      this.#renderer.resize(cssWidth, cssHeight);
    }

    if (this.#camera) {
      this.#camera.resize(cssWidth, cssHeight);
      if (!this.#hasInitialCameraPosition && rect.width > 0 && rect.height > 0) {
        this.#positionCameraForInitialView();
        this.#hasInitialCameraPosition = true;
      }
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

    if (this.#eventBus) {
      this.#eventBus.emit('viewport:resize', { ...this.#viewport });
    }
  }

  update(deltaTime) {
    this.#elapsedTime += deltaTime;

    if (this.#world) {
      this.#world.update(deltaTime);
    }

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

    if (this.#renderer && this.#world && this.#camera) {
      this.#renderer.clear();
      this.#renderer.render(this.#world, this.#camera);
    }

    const { dpr, scale, offsetX, offsetY } = this.#viewport;
    const { baseWidth, baseHeight } = this.#config.viewport;

    if (this.#systems.size > 0) {
      context.save();
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.translate(offsetX, offsetY);
      context.scale(scale, scale);

      for (const system of this.#systems.values()) {
        if (typeof system.render === 'function') {
          system.render(context, {
            baseWidth,
            baseHeight,
            viewport: this.#viewport,
            camera: this.#camera,
            world: this.#world,
          });
        }
      }

      context.restore();
    }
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
        world: this.#world,
        camera: this.#camera,
        renderer: this.#renderer,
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

  getWorld() {
    return this.#world;
  }

  getCamera() {
    return this.#camera;
  }

  getRenderer() {
    return this.#renderer;
  }

  getViewport() {
    return { ...this.#viewport };
  }

  #positionCameraForInitialView() {
    if (!this.#camera) {
      return;
    }

    // Place the ground surface around ~24% from the top so sky, topsoil,
    // upper strata, rock layers, and early mineral pockets are all visible.
    const visibleHeight = this.#camera.viewportHeight / this.#camera.zoom;
    const initialCameraY = Math.round(visibleHeight * 0.26);
    this.#camera.setPosition(0, initialCameraY);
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
    const context =
      this.#canvas.getContext('2d', {
        alpha: this.#config.canvas.alpha,
        desynchronized: this.#config.canvas.desynchronized,
      }) || this.#canvas.getContext('2d');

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
}

export default Game;
