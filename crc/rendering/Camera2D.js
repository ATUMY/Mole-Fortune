export class Camera2D {
  x;
  y;
  zoom;
  viewportWidth;
  viewportHeight;

  #minZoom;
  #maxZoom;

  constructor(options = {}) {
    const {
      x = 0,
      y = 0,
      zoom = 1,
      minZoom = 0.5,
      maxZoom = 2.5,
      viewportWidth = 1280,
      viewportHeight = 720,
    } = options;

    this.#minZoom = Math.max(0.1, Number(minZoom) || 0.5);
    this.#maxZoom = Math.max(this.#minZoom, Number(maxZoom) || 2.5);

    this.x = Number.isFinite(x) ? x : 0;
    this.y = Number.isFinite(y) ? y : 0;
    this.viewportWidth = Math.max(1, Number(viewportWidth) || 1280);
    this.viewportHeight = Math.max(1, Number(viewportHeight) || 720);
    this.zoom = this.#clampZoom(zoom);
  }

  setPosition(x, y) {
    if (Number.isFinite(x)) {
      this.x = x;
    }
    if (Number.isFinite(y)) {
      this.y = y;
    }
  }

  move(dx, dy) {
    if (Number.isFinite(dx)) {
      this.x += dx;
    }
    if (Number.isFinite(dy)) {
      this.y += dy;
    }
  }

  setZoom(zoom) {
    this.zoom = this.#clampZoom(zoom);
    return this.zoom;
  }

  getMinZoom() {
    return this.#minZoom;
  }

  getMaxZoom() {
    return this.#maxZoom;
  }

  resize(width, height) {
    if (Number.isFinite(width) && width > 0) {
      this.viewportWidth = width;
    }
    if (Number.isFinite(height) && height > 0) {
      this.viewportHeight = height;
    }
  }

  follow(targetX, targetY, smoothing = 1) {
    const t = Math.max(0, Math.min(1, Number(smoothing) || 1));
    if (Number.isFinite(targetX)) {
      this.x += (targetX - this.x) * t;
    }
    if (Number.isFinite(targetY)) {
      this.y += (targetY - this.y) * t;
    }
  }

  worldToScreen(worldX, worldY, out = null) {
    const screenX = (worldX - this.x) * this.zoom + this.viewportWidth * 0.5;
    const screenY = (worldY - this.y) * this.zoom + this.viewportHeight * 0.5;

    if (out) {
      out.x = screenX;
      out.y = screenY;
      return out;
    }

    return { x: screenX, y: screenY };
  }

  screenToWorld(screenX, screenY, out = null) {
    const worldX = (screenX - this.viewportWidth * 0.5) / this.zoom + this.x;
    const worldY = (screenY - this.viewportHeight * 0.5) / this.zoom + this.y;

    if (out) {
      out.x = worldX;
      out.y = worldY;
      return out;
    }

    return { x: worldX, y: worldY };
  }

  getVisibleWorldBounds(out = null) {
    const halfWorldWidth = (this.viewportWidth * 0.5) / this.zoom;
    const halfWorldHeight = (this.viewportHeight * 0.5) / this.zoom;

    const left = this.x - halfWorldWidth;
    const top = this.y - halfWorldHeight;
    const right = this.x + halfWorldWidth;
    const bottom = this.y + halfWorldHeight;
    const width = halfWorldWidth * 2;
    const height = halfWorldHeight * 2;

    if (out) {
      out.left = left;
      out.top = top;
      out.right = right;
      out.bottom = bottom;
      out.width = width;
      out.height = height;
      return out;
    }

    return { left, top, right, bottom, width, height };
  }

  #clampZoom(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      return this.zoom || 1;
    }
    return Math.max(this.#minZoom, Math.min(this.#maxZoom, numeric));
  }
}

export default Camera2D;
