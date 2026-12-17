import './style.css';
import { createBorschtScene } from './dishes/borscht/BorschtFlowScene';
import { createBurgerScene } from './dishes/burger/BurgerFlowScene';
import { createCakeScene } from './dishes/cake/CakeFlowScene';
import { createIceCreamScene } from './dishes/icecream/IceCreamFlowScene';
import { createPancakeScene } from './dishes/pancakes/PancakeFlowScene';
import { PizzaFlowScene } from './dishes/pizza/PizzaFlowScene';
import { createSaladScene } from './dishes/salad/SaladFlowScene';
import { createSandwichScene } from './dishes/sandwich/SandwichFlowScene';
import { audio } from './engine/audio';
import {
  drawFullscreenButton,
  drawSoundButton,
  FULLSCREEN_BTN,
  hitTestCircle,
  SOUND_BTN
} from './engine/drawing';
import { IdleHint } from './engine/hint';
import { InputListener, InputManager, PointerState } from './engine/input';
import { ParticleSystem } from './engine/particles';
import { Scene, SceneManager } from './engine/scene';
import { preloadAllSprites } from './engine/sprites';
import { Viewport } from './engine/viewport';
import { AssociationsScene } from './games/associations/AssociationsScene';
import { BalloonPopScene } from './games/balloons/BalloonPopScene';
import { RoadBuilderScene } from './games/builder/RoadBuilderScene';
import { CarWashScene } from './games/carwash/CarWashScene';
import { CountingScene } from './games/counting/CountingScene';
import { HideAndSeekScene } from './games/hideandseek/HideAndSeekScene';
import { MemoryScene } from './games/memory/MemoryScene';
import { MusicRoomScene } from './games/music/MusicRoomScene';
import { PatternScene } from './games/patterns/PatternScene';
import { PuzzleScene } from './games/puzzles/PuzzleScene';
import { RobotCheckScene } from './games/robotcheck/RobotCheckScene';
import { RobotCommandsScene } from './games/robotcommands/RobotCommandsScene';
import { SortingTrainScene } from './games/sorting/SortingTrainScene';
import { TracingScene } from './games/tracing/TracingScene';
import { HubScene, MiniGameId } from './scenes/HubScene';
import { DishId, MenuScene } from './scenes/MenuScene';

preloadAllSprites();

const canvas = document.getElementById('game');
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Canvas element #game not found');
}

const viewport = new Viewport(canvas);
const particles = new ParticleSystem();
const hint = new IdleHint();
const scenes = new SceneManager();
const input = new InputManager(viewport);

const supportsFullscreen = typeof document.documentElement.requestFullscreen === 'function';
let overlayCapturePointerId: number | null = null;
const rootInput: InputListener = {
  onPointerDown(p: PointerState): void {
    if (hitTestCircle(SOUND_BTN, p.x, p.y, 10)) {
      overlayCapturePointerId = p.id;
      const nowMuted = audio.toggleMute();
      if (!nowMuted) {
        audio.playPop(1.1);
      }
      return;
    }
    if (supportsFullscreen && hitTestCircle(FULLSCREEN_BTN, p.x, p.y, 10)) {
      overlayCapturePointerId = p.id;
      audio.playPop(1.05);
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      } else {
        void document.documentElement
          .requestFullscreen()
          .then(() => {
            const orient = screen.orientation as { lock?: (o: string) => Promise<void> } | undefined;
            return orient?.lock?.('landscape');
          })
          .catch(() => {});
      }
      return;
    }
    scenes.onPointerDown(p);
  },
  onPointerMove(p: PointerState): void {
    if (p.id === overlayCapturePointerId) return;
    scenes.onPointerMove(p);
  },
  onPointerUp(p: PointerState): void {
    if (p.id === overlayCapturePointerId) {
      overlayCapturePointerId = null;
      return;
    }
    scenes.onPointerUp(p);
  }
};

input.setListener(rootInput);
input.setActivityCallback(() => hint.notifyActivity());

let hubScene!: HubScene;
let menuScene!: MenuScene;

const goHub = (): void => {
  scenes.switchTo(hubScene);
};

const goKitchenMenu = (): void => {
  scenes.switchTo(menuScene);
};

const dishScenes: Record<DishId, Scene> = {
  pizza: new PizzaFlowScene(viewport, particles, hint, goKitchenMenu),
  burger: createBurgerScene(viewport, particles, hint, goKitchenMenu),
  cake: createCakeScene(viewport, particles, hint, goKitchenMenu),
  icecream: createIceCreamScene(viewport, particles, hint, goKitchenMenu),
  borscht: createBorschtScene(viewport, particles, hint, goKitchenMenu),
  pancakes: createPancakeScene(viewport, particles, hint, goKitchenMenu),
  sandwich: createSandwichScene(viewport, particles, hint, goKitchenMenu),
  salad: createSaladScene(viewport, particles, hint, goKitchenMenu)
};

menuScene = new MenuScene(
  viewport,
  particles,
  hint,
  (dishId) => {
    audio.nextTrack();
    scenes.switchTo(dishScenes[dishId]);
  },
  goHub
);

const gameScenes: Record<MiniGameId, Scene> = {
  kitchen: menuScene,
  carwash: new CarWashScene(viewport, particles, hint, goHub),
  hideandseek: new HideAndSeekScene(viewport, particles, hint, goHub),
  balloons: new BalloonPopScene(viewport, particles, hint, goHub),
  puzzles: new PuzzleScene(viewport, particles, hint, goHub),
  music: new MusicRoomScene(viewport, particles, hint, goHub),
  sorting: new SortingTrainScene(viewport, particles, hint, goHub),
  associations: new AssociationsScene(viewport, particles, hint, goHub),
  memory: new MemoryScene(viewport, particles, hint, goHub),
  builder: new RoadBuilderScene(viewport, particles, hint, goHub),
  counting: new CountingScene(viewport, particles, hint, goHub),
  patterns: new PatternScene(viewport, particles, hint, goHub),
  tracing: new TracingScene(viewport, particles, hint, goHub),
  robot_commands: new RobotCommandsScene(viewport, particles, hint, goHub),
  robot_check: new RobotCheckScene(viewport, particles, hint, goHub)
};

hubScene = new HubScene(viewport, particles, hint, (gameId) => {
  audio.nextTrack();
  scenes.switchTo(gameScenes[gameId]);
});

scenes.switchTo(hubScene, true);

const handleResize = (): void => {
  viewport.resize();
};
window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', handleResize);

let lastTime = performance.now();
function loop(now: number): void {
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  scenes.update(dt);
  particles.update(dt);
  hint.update(dt);

  viewport.beginFrame();
  scenes.render(viewport.ctx);
  particles.render(viewport.ctx);
  if (supportsFullscreen) {
    drawFullscreenButton(
      viewport.ctx,
      FULLSCREEN_BTN.x,
      FULLSCREEN_BTN.y,
      FULLSCREEN_BTN.r,
      Boolean(document.fullscreenElement)
    );
  }
  drawSoundButton(viewport.ctx, SOUND_BTN.x, SOUND_BTN.y, SOUND_BTN.r, audio.isMuted());
  hint.render(viewport.ctx);

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js');
  });
}
