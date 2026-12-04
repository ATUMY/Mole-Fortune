import { Config } from './core/Config.js';
import { Game } from './core/Game.js';

let gameInstance = null;

function renderStartupError(message) {
  const notificationRoot = document.getElementById('notification-root');
  if (!notificationRoot) {
    return;
  }

  notificationRoot.textContent = '';

  const banner = document.createElement('div');
  banner.className = 'boot-error-banner';
  banner.setAttribute('role', 'alert');
  banner.textContent = message;

  notificationRoot.appendChild(banner);
}

function bootstrap() {
  if (gameInstance !== null) {
    return;
  }

  const canvas = document.querySelector(Config.canvas.selector);
  const container = document.querySelector(Config.canvas.containerSelector);

  if (!(canvas instanceof HTMLCanvasElement)) {
    renderStartupError('Не удалось найти игровой Canvas для запуска.');
    console.error(
      `[main] Canvas element "${Config.canvas.selector}" was not found.`
    );
    return;
  }

  try {
    const game = new Game({
      config: Config,
      canvas,
      container,
    });

    game.init();
    game.start();
    gameInstance = game;
  } catch (error) {
    gameInstance = null;
    renderStartupError('Ошибка инициализации графического контекста.');
    console.error('[main] Failed to initialize Mole & Fortune:', error);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
