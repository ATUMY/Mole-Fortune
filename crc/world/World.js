import { Config } from '../core/Config.js';
import { TileMap } from './TileMap.js';
import { WorldGenerator } from './WorldGenerator.js';

export class World {
  #seed;
  #tileSize;
  #chunkSize;
  #generationSettings;
  #generator = null;
  #tileMap = null;
  #elapsedTime = 0;
  #isInitialized = false;

  constructor(options = {}) {
    const {
      seed = Config.DEFAULT_WORLD_SEED,
      tileSize = Config.TILE_SIZE,
      chunkSize = Config.CHUNK_SIZE,
      generationSettings = Config.WORLD_GENERATION_SETTINGS,
    } = options;

    this.#seed = seed;
    this.#tileSize = tileSize;
    this.#chunkSize = chunkSize;
    this.#generationSettings = generationSettings;
  }

  init() {
    if (this.#isInitialized) {
      return this;
    }

    this.#generator = new WorldGenerator(
      this.#seed,
      this.#generationSettings
    );
    this.#seed = this.#generator.getSeed();

    this.#tileMap = new TileMap({
      generator: this.#generator,
      tileSize: this.#tileSize,
      chunkSize: this.#chunkSize,
    });

    this.#isInitialized = true;
    return this;
  }

  update(deltaTime) {
    if (!this.#isInitialized) {
      return;
    }

    this.#elapsedTime += deltaTime;
  }

  getTileMap() {
    return this.#tileMap;
  }

  getGenerator() {
    return this.#generator;
  }

  getSeed() {
    return this.#seed;
  }

  setSeed(seed) {
    if (!this.#generator) {
      this.#seed = seed;
      return this.#seed;
    }

    this.#seed = this.#generator.setSeed(seed);
    if (this.#tileMap) {
      this.#tileMap.clearCache();
    }
    return this.#seed;
  }

  getWorldInfo() {
    return {
      seed: this.#seed,
      tileSize: this.#tileSize,
      chunkSize: this.#chunkSize,
      cachedChunks: this.#tileMap ? this.#tileMap.getCachedChunkCount() : 0,
      zonesCount: this.#generator ? this.#generator.getZones().length : 0,
      elapsedTime: this.#elapsedTime,
      initialized: this.#isInitialized,
    };
  }
}

export default World;
