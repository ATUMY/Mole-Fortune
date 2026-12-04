import { Config } from '../core/Config.js';
import { hasTileDefinition, TILE_IDS } from './TileDefinitions.js';

function normalizeSeed(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    return (Math.floor(seed) >>> 0) || 1;
  }

  if (typeof seed === 'string' && seed.length > 0) {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i += 1) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0) || 1;
  }

  return Config.DEFAULT_WORLD_SEED >>> 0;
}

function hash2D(x, y, seed, salt = 0) {
  let h = Math.imul(x | 0, 374761393);
  h = (h + Math.imul(y | 0, 668265263)) | 0;
  h = (h + Math.imul(seed | 0, 1442695041)) | 0;
  h = (h + Math.imul(salt | 0, 1274126177)) | 0;
  h ^= h >>> 13;
  h = Math.imul(h, 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function valueNoise2D(x, y, seed, salt = 0) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = x0 + 1;
  const y1 = y0 + 1;

  const sx = smoothstep(x - x0);
  const sy = smoothstep(y - y0);

  const n00 = hash2D(x0, y0, seed, salt);
  const n10 = hash2D(x1, y0, seed, salt);
  const n01 = hash2D(x0, y1, seed, salt);
  const n11 = hash2D(x1, y1, seed, salt);

  const ix0 = lerp(n00, n10, sx);
  const ix1 = lerp(n01, n11, sx);
  return lerp(ix0, ix1, sy);
}

function fbm2D(x, y, seed, salt = 0, octaves = 2) {
  let sum = 0;
  let amplitude = 1;
  let frequency = 1;
  let maxAmplitude = 0;

  for (let i = 0; i < octaves; i += 1) {
    sum +=
      valueNoise2D(x * frequency, y * frequency, seed, salt + i * 31) *
      amplitude;
    maxAmplitude += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }

  return sum / maxAmplitude;
}

export class WorldGenerator {
  #seed;
  #settings;
  #zones;

  constructor(seed = Config.DEFAULT_WORLD_SEED, settings = Config.WORLD_GENERATION_SETTINGS) {
    this.#seed = normalizeSeed(seed);
    this.#settings = settings || Config.WORLD_GENERATION_SETTINGS;
    this.#zones = Array.isArray(this.#settings.zones)
      ? [...this.#settings.zones]
      : [...Config.WORLD_GENERATION_SETTINGS.zones];
  }

  getSeed() {
    return this.#seed;
  }

  setSeed(seed) {
    this.#seed = normalizeSeed(seed);
    return this.#seed;
  }

  getZones() {
    return this.#zones;
  }

  registerZone(zoneConfig) {
    if (!zoneConfig || typeof zoneConfig !== 'object') {
      throw new TypeError('WorldGenerator: zoneConfig must be an object.');
    }
    this.#zones.push(zoneConfig);
    this.#zones.sort((a, b) => a.minDepth - b.minDepth);
  }

  getSurfaceY(tileX) {
    const baseY = this.#settings.baseSurfaceY ?? 0;
    const amplitude = this.#settings.surfaceAmplitude ?? 1.5;
    const frequency = this.#settings.surfaceFrequency ?? 0.09;

    const ridge = valueNoise2D(tileX * frequency, 0.25, this.#seed, 101);
    const detail = valueNoise2D(tileX * frequency * 2.3, 4.75, this.#seed, 202);
    const combined = (ridge * 0.72 + detail * 0.28) * 2 - 1;

    return Math.round(baseY + combined * amplitude);
  }

  getZoneByDepth(depth) {
    const safeDepth = Math.max(0, depth);

    for (let i = 0; i < this.#zones.length; i += 1) {
      const zone = this.#zones[i];
      if (safeDepth >= zone.minDepth && safeDepth <= zone.maxDepth) {
        return zone;
      }
    }

    return this.#zones[this.#zones.length - 1];
  }

  getTileAt(tileX, tileY) {
    const x = Math.floor(tileX);
    const y = Math.floor(tileY);

    const surfaceY = this.getSurfaceY(x);
    if (y < surfaceY) {
      return TILE_IDS.AIR;
    }

    const depth = y - surfaceY;
    const zone = this.getZoneByDepth(depth);

    // Keep the immediate surface layer mostly soil with organic clay/sand pockets.
    const topsoilDepth = this.#settings.topsoilDepth ?? 4;
    if (depth <= 1) {
      return TILE_IDS.SOIL;
    }

    const strataJitter =
      (valueNoise2D(x * 0.16, y * 0.12, this.#seed, 307) - 0.5) * 2.2;
    const effectiveDepth = Math.max(0, depth + strataJitter);

    if (effectiveDepth < topsoilDepth) {
      const pocketNoise = fbm2D(x * 0.22, y * 0.22, this.#seed, 409, 2);
      if (pocketNoise > 0.72) {
        return TILE_IDS.CLAY;
      }
      if (pocketNoise < 0.28 && depth >= 2) {
        return TILE_IDS.SAND;
      }
      return TILE_IDS.SOIL;
    }

    // Evaluate secondary deposits / veins deterministically in order of rarity.
    const secondaryTiles = zone.secondaryTiles || [];
    for (let i = secondaryTiles.length - 1; i >= 0; i -= 1) {
      const deposit = secondaryTiles[i];
      if (!deposit || !hasTileDefinition(deposit.tileId)) {
        continue;
      }

      const scale = deposit.veinScale || 0.22;
      const salt = 700 + i * 97 + zone.minDepth * 13;

      // Warp coordinates slightly so veins look natural rather than boxy.
      const warpX =
        (valueNoise2D(x * 0.11, y * 0.11, this.#seed, salt + 1) - 0.5) * 2.4;
      const warpY =
        (valueNoise2D(x * 0.11, y * 0.11, this.#seed, salt + 2) - 0.5) * 2.4;

      const veinNoise = fbm2D(
        (x + warpX) * scale,
        (y + warpY) * scale,
        this.#seed,
        salt + 3,
        2
      );

      const threshold = deposit.threshold ?? 0.68;
      if (veinNoise >= threshold) {
        const microGate = hash2D(x, y, this.#seed, salt + 5);
        const density = Math.min(1, (deposit.chance ?? 0.25) * 2.6 + 0.35);
        if (microGate <= density) {
          return deposit.tileId;
        }
      }
    }

    // Smooth boundary transition toward the next rock layer near the bottom of the zone.
    if (
      zone.transitionTile &&
      hasTileDefinition(zone.transitionTile) &&
      typeof zone.transitionStartDepth === 'number' &&
      effectiveDepth >= zone.transitionStartDepth
    ) {
      const span = Math.max(1, zone.maxDepth - zone.transitionStartDepth + 1);
      const progress = Math.min(
        1,
        (effectiveDepth - zone.transitionStartDepth) / span
      );
      const blendNoise = fbm2D(x * 0.17, y * 0.17, this.#seed, 911, 2);
      if (blendNoise < progress * 0.85) {
        return zone.transitionTile;
      }
    }

    return hasTileDefinition(zone.baseTile) ? zone.baseTile : TILE_IDS.STONE;
  }
}

export default WorldGenerator;
