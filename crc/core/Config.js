function deepFreeze(target) {
  if (target === null || typeof target !== 'object') {
    return target;
  }

  Object.freeze(target);

  for (const key of Object.keys(target)) {
    const value = target[key];
    if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  }

  return target;
}

export const Config = deepFreeze({
  app: {
    name: 'Mole & Fortune',
    subtitle: 'Prototype',
    version: '0.2.0',
  },
  viewport: {
    baseWidth: 1280,
    baseHeight: 720,
    minWidth: 320,
    minHeight: 240,
    orientation: 'landscape',
    aspectRatio: 16 / 9,
  },
  loop: {
    targetFps: 60,
    fixedDeltaTime: 1 / 60,
    maxDeltaTime: 0.05,
    pauseOnHidden: true,
  },
  canvas: {
    selector: '#game-canvas',
    containerSelector: '#game-container',
    alpha: false,
    desynchronized: false,
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'high',
    maxDevicePixelRatio: 2,
    backgroundColor: '#0b1b13',
  },
  responsive: {
    fitMode: 'contain',
    safeAreaAware: true,
  },
  palette: {
    bgDeep: '#08150f',
    bgMid: '#0f261b',
    bgLight: '#173827',
    glowCenter: 'rgba(84, 152, 108, 0.16)',
    contourStroke: 'rgba(154, 198, 162, 0.07)',
    frameStroke: 'rgba(176, 208, 180, 0.16)',
    accentLine: '#9fb886',
    titleText: '#eef4ea',
    subtitleText: '#9bb5a0',
    skyTop: '#0a1812',
    skyMid: '#12291e',
    skyHorizon: '#1d3b2b',
    horizonRidgeFar: '#10241a',
    horizonRidgeNear: '#153022',
    surfaceTurf: '#335d3b',
    surfaceTurfHighlight: '#4a7a4f',
    surfaceRootShadow: '#233c26',
  },
  TILE_SIZE: 32,
  CHUNK_SIZE: 16,
  DEFAULT_WORLD_SEED: 4827101,
  CAMERA_MIN_ZOOM: 0.5,
  CAMERA_MAX_ZOOM: 2.5,
  CAMERA_DEFAULT_ZOOM: 1,
  WORLD_GENERATION_SETTINGS: {
    baseSurfaceY: 0,
    surfaceAmplitude: 1.5,
    surfaceFrequency: 0.09,
    topsoilDepth: 3,
    zones: [
      {
        id: 'zone_1_upper_soils',
        name: 'Верхние грунты',
        minDepth: 0,
        maxDepth: 9,
        baseTile: 'soil',
        transitionTile: 'stone',
        transitionStartDepth: 4,
        secondaryTiles: [
          { tileId: 'clay', chance: 0.25, veinScale: 0.2, threshold: 0.61 },
          { tileId: 'sand', chance: 0.22, veinScale: 0.22, threshold: 0.64 },
          { tileId: 'stone', chance: 0.42, veinScale: 0.16, threshold: 0.54 },
        ],
      },
      {
        id: 'zone_2_sedimentary',
        name: 'Осадочные породы',
        minDepth: 10,
        maxDepth: 28,
        baseTile: 'stone',
        transitionTile: 'limestone',
        transitionStartDepth: 20,
        secondaryTiles: [
          { tileId: 'limestone', chance: 0.34, veinScale: 0.15, threshold: 0.57 },
          { tileId: 'coal', chance: 0.18, veinScale: 0.25, threshold: 0.66 },
          { tileId: 'iron_ore', chance: 0.08, veinScale: 0.29, threshold: 0.74 },
          { tileId: 'clay', chance: 0.08, veinScale: 0.21, threshold: 0.74 },
        ],
      },
      {
        id: 'zone_3_limestone_strata',
        name: 'Известняковые пласты',
        minDepth: 29,
        maxDepth: 54,
        baseTile: 'limestone',
        transitionTile: 'slate',
        transitionStartDepth: 45,
        secondaryTiles: [
          { tileId: 'stone', chance: 0.28, veinScale: 0.14, threshold: 0.57 },
          { tileId: 'iron_ore', chance: 0.15, veinScale: 0.26, threshold: 0.69 },
          { tileId: 'quartz', chance: 0.1, veinScale: 0.3, threshold: 0.74 },
          { tileId: 'coal', chance: 0.1, veinScale: 0.25, threshold: 0.73 },
        ],
      },
      {
        id: 'zone_4_slate_layers',
        name: 'Сланцевые породы',
        minDepth: 59,
        maxDepth: 88,
        baseTile: 'slate',
        transitionTile: 'granite',
        transitionStartDepth: 78,
        secondaryTiles: [
          { tileId: 'stone', chance: 0.2, veinScale: 0.15, threshold: 0.61 },
          { tileId: 'copper_ore', chance: 0.14, veinScale: 0.27, threshold: 0.71 },
          { tileId: 'silver_ore', chance: 0.08, veinScale: 0.31, threshold: 0.77 },
          { tileId: 'iron_ore', chance: 0.09, veinScale: 0.26, threshold: 0.74 },
        ],
      },
      {
        id: 'zone_5_granite_beds',
        name: 'Гранитные пласты',
        minDepth: 89,
        maxDepth: 126,
        baseTile: 'granite',
        transitionTile: 'granite',
        transitionStartDepth: 120,
        secondaryTiles: [
          { tileId: 'slate', chance: 0.22, veinScale: 0.14, threshold: 0.6 },
          { tileId: 'gold_ore', chance: 0.09, veinScale: 0.32, threshold: 0.77 },
          { tileId: 'crystal', chance: 0.05, veinScale: 0.36, threshold: 0.82 },
          { tileId: 'quartz', chance: 0.08, veinScale: 0.29, threshold: 0.75 },
        ],
      },
      {
        id: 'zone_6_abyssal_rock',
        name: 'Глубинные породы',
        minDepth: 127,
        maxDepth: Number.POSITIVE_INFINITY,
        baseTile: 'granite',
        transitionTile: 'slate',
        transitionStartDepth: 160,
        secondaryTiles: [
          { tileId: 'slate', chance: 0.26, veinScale: 0.13, threshold: 0.58 },
          { tileId: 'crystal', chance: 0.08, veinScale: 0.35, threshold: 0.78 },
          { tileId: 'gold_ore', chance: 0.1, veinScale: 0.31, threshold: 0.75 },
          { tileId: 'silver_ore', chance: 0.09, veinScale: 0.3, threshold: 0.76 },
          { tileId: 'quartz', chance: 0.1, veinScale: 0.28, threshold: 0.74 },
        ],
      },
    ],
  },
  debug: {
    enabled: false,
    logEvents: false,
    logStateChanges: false,
  },
});

export default Config;
