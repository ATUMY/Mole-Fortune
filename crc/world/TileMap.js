import { Config } from '../core/Config.js';
import { hasTileDefinition, TILE_IDS } from './TileDefinitions.js';

function positiveModulo(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

export class TileMap {
  #tileSize;
  #chunkSize;
  #generator;
  #chunks = new Map();

  constructor(options = {}) {
    const {
      generator,
      tileSize = Config.TILE_SIZE,
      chunkSize = Config.CHUNK_SIZE,
    } = options;

    if (!generator || typeof generator.getTileAt !== 'function') {
      throw new TypeError(
        'TileMap: a valid WorldGenerator with getTileAt() is required.'
      );
    }

    this.#generator = generator;
    this.#tileSize = Math.max(1, Number(tileSize) || Config.TILE_SIZE);
    this.#chunkSize = Math.max(1, Number(chunkSize) || Config.CHUNK_SIZE);
  }

  getTileSize() {
    return this.#tileSize;
  }

  getChunkSize() {
    return this.#chunkSize;
  }

  getCachedChunkCount() {
    return this.#chunks.size;
  }

  hasChunk(chunkX, chunkY) {
    const cx = Math.floor(chunkX);
    const cy = Math.floor(chunkY);
    return this.#chunks.has(`${cx},${cy}`);
  }

  getChunk(chunkX, chunkY) {
    const cx = Math.floor(chunkX);
    const cy = Math.floor(chunkY);
    const key = `${cx},${cy}`;

    const cached = this.#chunks.get(key);
    if (cached) {
      return cached;
    }

    return this.#createChunk(cx, cy, key);
  }

  getTile(tileX, tileY) {
    const tx = Math.floor(tileX);
    const ty = Math.floor(tileY);
    const size = this.#chunkSize;

    const chunkX = Math.floor(tx / size);
    const chunkY = Math.floor(ty / size);
    const localX = positiveModulo(tx, size);
    const localY = positiveModulo(ty, size);

    const chunk = this.getChunk(chunkX, chunkY);
    return chunk.tiles[localY * size + localX];
  }

  getTileAtWorldPosition(worldX, worldY) {
    const tileX = Math.floor(worldX / this.#tileSize);
    const tileY = Math.floor(worldY / this.#tileSize);
    return this.getTile(tileX, tileY);
  }

  worldToTile(worldX, worldY) {
    return {
      tileX: Math.floor(worldX / this.#tileSize),
      tileY: Math.floor(worldY / this.#tileSize),
    };
  }

  setTile(tileX, tileY, tileId) {
    if (!hasTileDefinition(tileId)) {
      throw new Error(`TileMap: unknown tileId "${tileId}".`);
    }

    const tx = Math.floor(tileX);
    const ty = Math.floor(tileY);
    const size = this.#chunkSize;

    const chunkX = Math.floor(tx / size);
    const chunkY = Math.floor(ty / size);
    const localX = positiveModulo(tx, size);
    const localY = positiveModulo(ty, size);
    const index = localY * size + localX;

    const chunk = this.getChunk(chunkX, chunkY);
    const previousTile = chunk.tiles[index];

    if (previousTile === tileId) {
      return false;
    }

    chunk.tiles[index] = tileId;
    chunk.modifiedFlags[index] =
      tileId !== chunk.generatedTiles[index] ? 1 : 0;
    chunk.isDirty = true;

    return true;
  }

  isTileModified(tileX, tileY) {
    const tx = Math.floor(tileX);
    const ty = Math.floor(tileY);
    const size = this.#chunkSize;

    const chunkX = Math.floor(tx / size);
    const chunkY = Math.floor(ty / size);
    const key = `${chunkX},${chunkY}`;
    const chunk = this.#chunks.get(key);

    if (!chunk) {
      return false;
    }

    const localX = positiveModulo(tx, size);
    const localY = positiveModulo(ty, size);
    return chunk.modifiedFlags[localY * size + localX] === 1;
  }

  getOriginalTile(tileX, tileY) {
    const tx = Math.floor(tileX);
    const ty = Math.floor(tileY);
    const size = this.#chunkSize;

    const chunkX = Math.floor(tx / size);
    const chunkY = Math.floor(ty / size);
    const localX = positiveModulo(tx, size);
    const localY = positiveModulo(ty, size);

    const chunk = this.getChunk(chunkX, chunkY);
    return chunk.generatedTiles[localY * size + localX];
  }

  clearCache() {
    this.#chunks.clear();
  }

  #createChunk(chunkX, chunkY, key) {
    const size = this.#chunkSize;
    const total = size * size;
    const tiles = new Array(total);
    const generatedTiles = new Array(total);
    const modifiedFlags = new Uint8Array(total);

    const startTileX = chunkX * size;
    const startTileY = chunkY * size;

    for (let ly = 0; ly < size; ly += 1) {
      const worldTileY = startTileY + ly;
      const rowOffset = ly * size;

      for (let lx = 0; lx < size; lx += 1) {
        const worldTileX = startTileX + lx;
        const tileId =
          this.#generator.getTileAt(worldTileX, worldTileY) || TILE_IDS.AIR;
        const index = rowOffset + lx;
        tiles[index] = tileId;
        generatedTiles[index] = tileId;
      }
    }

    const chunk = {
      key,
      chunkX,
      chunkY,
      size,
      tiles,
      generatedTiles,
      modifiedFlags,
      isDirty: false,
    };

    this.#chunks.set(key, chunk);
    return chunk;
  }
}

export default TileMap;
