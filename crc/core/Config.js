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
    version: '0.1.0',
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
  },
  debug: {
    enabled: false,
    logEvents: false,
    logStateChanges: false,
  },
});

export default Config;
