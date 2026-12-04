import { Config } from '../core/Config.js';
import { getAllTileDefinitions, getTileDefinition, TILE_IDS } from '../world/TileDefinitions.js';

function hashTileCoords(tileX, tileY) {
  let h = Math.imul(tileX | 0, 374761393) + Math.imul(tileY | 0, 668265263);
  h = (h ^ (h >>> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0);
}

function adjustHexColor(hex, delta) {
  if (typeof hex !== 'string' || !hex.startsWith('#') || hex.length !== 7) {
    return hex;
  }

  const r = Math.max(0, Math.min(255, parseInt(hex.slice(1, 3), 16) + delta));
  const g = Math.max(0, Math.min(255, parseInt(hex.slice(3, 5), 16) + delta));
  const b = Math.max(0, Math.min(255, parseInt(hex.slice(5, 7), 16) + delta));

  return (
    '#' +
    r.toString(16).padStart(2, '0') +
    g.toString(16).padStart(2, '0') +
    b.toString(16).padStart(2, '0')
  );
}

const SHADE_OFFSETS = [-7, -2, 3, 7];

export class CanvasRenderer {
  #canvas;
  #context;
  #config;
  #dpr = 1;
  #width = 0;
  #height = 0;
  #isDestroyed = false;

  #boundsScratch = {
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    width: 0,
    height: 0,
  };

  #tilePaletteCache = new Map();

  constructor(canvas, options = {}) {
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new TypeError('CanvasRenderer: valid HTMLCanvasElement is required.');
    }

    const {
      config = Config,
      context = null,
    } = options;

    this.#canvas = canvas;
    this.#config = config;
    this.#context =
      context ||
      this.#canvas.getContext('2d', {
        alpha: this.#config.canvas.alpha,
        desynchronized: this.#config.canvas.desynchronized,
      });

    if (!this.#context) {
      throw new Error('CanvasRenderer: unable to acquire 2D rendering context.');
    }

    this.#buildPaletteCache();
  }

  getContext() {
    return this.#context;
  }

  resize(width, height) {
    if (this.#isDestroyed) {
      return;
    }

    const cssWidth = Math.max(1, Math.round(width));
    const cssHeight = Math.max(1, Math.round(height));
    const rawDpr =
      typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const dpr = Math.min(rawDpr, this.#config.canvas.maxDevicePixelRatio);

    const pixelWidth = Math.max(1, Math.round(cssWidth * dpr));
    const pixelHeight = Math.max(1, Math.round(cssHeight * dpr));

    if (
      this.#canvas.width !== pixelWidth ||
      this.#canvas.height !== pixelHeight
    ) {
      this.#canvas.width = pixelWidth;
      this.#canvas.height = pixelHeight;
    }

    this.#width = cssWidth;
    this.#height = cssHeight;
    this.#dpr = dpr;

    this.#context.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.#context.imageSmoothingEnabled =
      this.#config.canvas.imageSmoothingEnabled;
    if (this.#config.canvas.imageSmoothingQuality) {
      this.#context.imageSmoothingQuality =
        this.#config.canvas.imageSmoothingQuality;
    }
  }

  clear() {
    if (this.#isDestroyed || !this.#context) {
      return;
    }

    const ctx = this.#context;
    ctx.setTransform(this.#dpr, 0, 0, this.#dpr, 0, 0);
    ctx.fillStyle = this.#config.palette.bgDeep;
    ctx.fillRect(0, 0, this.#width, this.#height);
  }

  render(world, camera) {
    if (this.#isDestroyed || !this.#context || !world || !camera) {
      return;
    }

    const tileMap = world.getTileMap();
    if (!tileMap) {
      return;
    }

    const ctx = this.#context;
    const width = this.#width || camera.viewportWidth;
    const height = this.#height || camera.viewportHeight;
    const bounds = camera.getVisibleWorldBounds(this.#boundsScratch);

    ctx.save();
    ctx.setTransform(this.#dpr, 0, 0, this.#dpr, 0, 0);

    this.#renderAtmosphere(ctx, width, height, bounds, camera);
    this.#renderVisibleTiles(ctx, tileMap, camera, bounds, width, height);

    ctx.restore();
  }

  destroy() {
    this.#isDestroyed = true;
    this.#tilePaletteCache.clear();
  }

  #buildPaletteCache() {
    const definitions = getAllTileDefinitions();

    for (const def of definitions) {
      if (def.id === TILE_IDS.AIR) {
        continue;
      }

      const shades = SHADE_OFFSETS.map((delta) =>
        adjustHexColor(def.color, delta)
      );
      const borderColor = adjustHexColor(def.color, -18);
      const highlightColor = adjustHexColor(def.color, 14);

      this.#tilePaletteCache.set(def.id, {
        def,
        shades,
        borderColor,
        highlightColor,
      });
    }
  }

  #getCachedPalette(tileId) {
    const entry = this.#tilePaletteCache.get(tileId);
    if (entry) {
      return entry;
    }

    const fallback = getTileDefinition(tileId);
    return this.#tilePaletteCache.get(fallback.id);
  }

  #renderAtmosphere(ctx, width, height, bounds, camera) {
    const { palette } = this.#config;
    const horizonScreenY = (0 - camera.y) * camera.zoom + height * 0.5;

    if (bounds.top < 120) {
      const skyBottom = Math.max(0, Math.min(height, horizonScreenY + 48 * camera.zoom));
      const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(1, skyBottom));
      skyGrad.addColorStop(0, palette.skyTop);
      skyGrad.addColorStop(0.6, palette.skyMid);
      skyGrad.addColorStop(1, palette.skyHorizon);

      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, skyBottom);

      if (skyBottom > 24) {
        this.#renderDistantRidges(
          ctx,
          width,
          horizonScreenY,
          camera,
          palette.horizonRidgeFar,
          0.18,
          36,
          0.0045
        );
        this.#renderDistantRidges(
          ctx,
          width,
          horizonScreenY + 10 * camera.zoom,
          camera,
          palette.horizonRidgeNear,
          0.32,
          24,
          0.0075
        );
      }
    }

    if (horizonScreenY < height) {
      const groundTop = Math.max(0, horizonScreenY);
      ctx.fillStyle = palette.bgDeep;
      ctx.fillRect(0, groundTop, width, height - groundTop);
    }
  }

  #renderDistantRidges(
    ctx,
    width,
    baselineY,
    camera,
    fillStyle,
    parallax,
    amplitude,
    frequency
  ) {
    const zoom = camera.zoom;
    const step = 32;
    const offset = camera.x * parallax;

    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(0, baselineY + 80 * zoom);

    for (let sx = 0; sx <= width + step; sx += step) {
      const sampleX = sx / zoom + offset;
      const wave =
        Math.sin(sampleX * frequency) * 0.65 +
        Math.cos(sampleX * frequency * 2.1 + 1.4) * 0.35;
      const sy = baselineY - (amplitude * 0.6 + wave * amplitude * 0.4) * zoom;
      ctx.lineTo(sx, sy);
    }

    ctx.lineTo(width, baselineY + 80 * zoom);
    ctx.closePath();
    ctx.fill();
  }

  #renderVisibleTiles(ctx, tileMap, camera, bounds, width, height) {
    const tileSize = tileMap.getTileSize();
    const zoom = camera.zoom;
    const halfW = width * 0.5;
    const halfH = height * 0.5;
    const camX = camera.x;
    const camY = camera.y;

    const minTileX = Math.floor(bounds.left / tileSize) - 1;
    const maxTileX = Math.floor(bounds.right / tileSize) + 1;
    const minTileY = Math.floor(bounds.top / tileSize) - 1;
    const maxTileY = Math.floor(bounds.bottom / tileSize) + 1;

    for (let ty = minTileY; ty <= maxTileY; ty += 1) {
      const worldTop = ty * tileSize;
      const sy0 = Math.floor((worldTop - camY) * zoom + halfH);
      const sy1 = Math.floor((worldTop + tileSize - camY) * zoom + halfH);
      const drawH = sy1 - sy0;

      if (drawH <= 0 || sy1 < 0 || sy0 > height) {
        continue;
      }

      for (let tx = minTileX; tx <= maxTileX; tx += 1) {
        const tileId = tileMap.getTile(tx, ty);
        if (tileId === TILE_IDS.AIR) {
          continue;
        }

        const worldLeft = tx * tileSize;
        const sx0 = Math.floor((worldLeft - camX) * zoom + halfW);
        const sx1 = Math.floor((worldLeft + tileSize - camX) * zoom + halfW);
        const drawW = sx1 - sx0;

        if (drawW <= 0 || sx1 < 0 || sx0 > width) {
          continue;
        }

        const hash = hashTileCoords(tx, ty);
        const paletteEntry = this.#getCachedPalette(tileId);
        const shadeIndex = hash & 3;

        // Base fill
        ctx.fillStyle = paletteEntry.shades[shadeIndex];
        ctx.fillRect(sx0, sy0, drawW, drawH);

        // Subtle deterministic border / bevel lines
        const tileAbove = tileMap.getTile(tx, ty - 1);
        const tileLeft = tileMap.getTile(tx - 1, ty);

        if (tileAbove === TILE_IDS.AIR) {
          this.#renderSurfaceCap(ctx, sx0, sy0, drawW, drawH, hash);
        } else if (tileAbove !== tileId) {
          ctx.fillStyle = paletteEntry.highlightColor;
          ctx.fillRect(sx0, sy0, drawW, Math.max(1, Math.round(zoom * 1.5)));
        } else {
          ctx.fillStyle = paletteEntry.borderColor;
          ctx.fillRect(sx0, sy0, drawW, 1);
        }

        if (tileLeft !== tileId && tileLeft !== TILE_IDS.AIR) {
          ctx.fillStyle = paletteEntry.borderColor;
          ctx.fillRect(sx0, sy0, 1, drawH);
        }

        // Deterministic material texture details
        if (drawW >= 10 && drawH >= 10) {
          this.#renderTileDetails(
            ctx,
            tileId,
            paletteEntry.def,
            sx0,
            sy0,
            drawW,
            drawH,
            hash
          );
        }
      }
    }
  }

  #renderSurfaceCap(ctx, sx, sy, w, h, hash) {
    const { palette } = this.#config;
    const turfHeight = Math.max(3, Math.round(h * 0.24));
    const highlightHeight = Math.max(1, Math.round(turfHeight * 0.42));

    ctx.fillStyle = palette.surfaceRootShadow;
    ctx.fillRect(sx, sy + turfHeight, w, Math.max(2, Math.round(h * 0.08)));

    ctx.fillStyle = palette.surfaceTurf;
    ctx.fillRect(sx, sy, w, turfHeight);

    ctx.fillStyle = palette.surfaceTurfHighlight;
    ctx.fillRect(sx, sy, w, highlightHeight);

    // Small deterministic turf blades along top edge
    const bladeCount = 2 + (hash % 3);
    ctx.fillStyle = palette.surfaceTurfHighlight;
    for (let i = 0; i < bladeCount; i += 1) {
      const offsetRatio = (((hash >> (i * 4)) & 0x0f) + 1) / 17;
      const bladeX = sx + Math.floor(w * offsetRatio);
      const bladeW = Math.max(1, Math.round(w * 0.07));
      const bladeH = Math.max(2, Math.round(h * 0.12));
      ctx.fillRect(bladeX, sy - bladeH + 1, bladeW, bladeH);
    }
  }

  #renderTileDetails(ctx, tileId, def, sx, sy, w, h, hash) {
    const secondary = def.secondaryColor;
    const p1x = sx + Math.floor(w * (0.18 + ((hash & 7) / 7) * 0.24));
    const p1y = sy + Math.floor(h * (0.22 + (((hash >> 3) & 7) / 7) * 0.24));
    const p2x = sx + Math.floor(w * (0.52 + (((hash >> 6) & 7) / 7) * 0.26));
    const p2y = sy + Math.floor(h * (0.56 + (((hash >> 9) & 7) / 7) * 0.24));

    ctx.fillStyle = secondary;

    switch (tileId) {
      case TILE_IDS.SOIL:
      case TILE_IDS.SAND: {
        const dot = Math.max(1, Math.round(w * 0.08));
        ctx.fillRect(p1x, p1y, dot, dot);
        ctx.fillRect(p2x, p2y, dot, dot);
        if ((hash & 16) !== 0) {
          ctx.fillRect(
            sx + Math.floor(w * 0.35),
            sy + Math.floor(h * 0.72),
            Math.max(2, Math.round(w * 0.16)),
            Math.max(1, Math.round(h * 0.06))
          );
        }
        break;
      }

      case TILE_IDS.CLAY:
      case TILE_IDS.LIMESTONE: {
        const bandH = Math.max(1, Math.round(h * 0.1));
        ctx.fillRect(
          sx + Math.floor(w * 0.14),
          p1y,
          Math.floor(w * 0.54),
          bandH
        );
        ctx.fillRect(
          sx + Math.floor(w * 0.3),
          p2y,
          Math.floor(w * 0.5),
          bandH
        );
        break;
      }

      case TILE_IDS.STONE:
      case TILE_IDS.GRANITE: {
        const chunkW = Math.max(2, Math.round(w * 0.2));
        const chunkH = Math.max(2, Math.round(h * 0.12));
        ctx.fillRect(p1x, p1y, chunkW, chunkH);
        ctx.fillRect(p2x - 2, p2y, Math.max(2, Math.round(w * 0.14)), chunkH);
        break;
      }

      case TILE_IDS.SLATE: {
        const layerH = Math.max(1, Math.round(h * 0.08));
        ctx.fillRect(sx + Math.floor(w * 0.1), sy + Math.floor(h * 0.32), Math.floor(w * 0.68), layerH);
        ctx.fillRect(sx + Math.floor(w * 0.22), sy + Math.floor(h * 0.66), Math.floor(w * 0.66), layerH);
        break;
      }

      case TILE_IDS.COAL: {
        const s1 = Math.max(3, Math.round(w * 0.24));
        const s2 = Math.max(2, Math.round(w * 0.18));
        ctx.fillRect(p1x, p1y, s1, s2);
        ctx.fillRect(p2x, p2y, s2, s1);
        break;
      }

      case TILE_IDS.IRON_ORE:
      case TILE_IDS.COPPER_ORE:
      case TILE_IDS.SILVER_ORE:
      case TILE_IDS.GOLD_ORE: {
        const oreW = Math.max(3, Math.round(w * 0.2));
        const oreH = Math.max(3, Math.round(h * 0.18));
        ctx.fillRect(p1x, p1y, oreW, oreH);
        ctx.fillRect(p2x, p2y, Math.max(2, Math.round(w * 0.16)), oreH);
        ctx.fillRect(
          sx + Math.floor(w * 0.44),
          sy + Math.floor(h * 0.34),
          Math.max(2, Math.round(w * 0.12)),
          Math.max(2, Math.round(h * 0.12))
        );
        break;
      }

      case TILE_IDS.QUARTZ:
      case TILE_IDS.CRYSTAL: {
        const shardW = Math.max(2, Math.round(w * 0.14));
        const shardH = Math.max(4, Math.round(h * 0.34));
        ctx.fillRect(p1x, p1y, shardW, shardH);
        ctx.fillRect(p2x, p2y - Math.floor(shardH * 0.4), shardW, shardH);
        break;
      }

      default:
        break;
    }
  }
}

export default CanvasRenderer;
