import { audio } from '../../engine/audio';
import {
  drawHomeButton,
  drawKitchenBackground,
  drawNextButton,
  drawStepProgressBar,
  hitTestCircle
} from '../../engine/drawing';
import { IdleHint } from '../../engine/hint';
import { PointerState } from '../../engine/input';
import { ParticleSystem } from '../../engine/particles';
import { Scene } from '../../engine/scene';
import { Viewport } from '../../engine/viewport';
import { DishStep } from './StepTypes';

const HOME_BTN = { x: 56, y: 50, r: 34 };
const NEXT_BTN = { x: 1180, y: 615, r: 58 };

export class DishFlowScene implements Scene {
  protected readonly viewport: Viewport;
  protected readonly particles: ParticleSystem;
  protected readonly hint: IdleHint;
  protected readonly onGoHome: () => void;
  private readonly buildSteps: (restart: () => void, goHome: () => void) => DishStep[];

  private steps: DishStep[] = [];
  private stepIndex = 0;
  private time = 0;

  constructor(
    viewport: Viewport,
    particles: ParticleSystem,
    hint: IdleHint,
    onGoHome: () => void,
    buildSteps: (restart: () => void, goHome: () => void) => DishStep[]
  ) {
    this.viewport = viewport;
    this.particles = particles;
    this.hint = hint;
    this.onGoHome = onGoHome;
    this.buildSteps = buildSteps;
  }

  public enter(): void {
    this.restartFlow();
  }

  public exit(): void {
    this.currentStep()?.exit();
    this.hint.setConfig(null);
  }

  public restartFlow = (): void => {
    this.currentStep()?.exit();
    this.particles.clear();
    this.time = 0;
    this.stepIndex = 0;
    this.steps = this.buildSteps(this.restartFlow, this.onGoHome);
    this.enterCurrentStep();
  };

  private enterCurrentStep(): void {
    this.currentStep()?.enter({
      particles: this.particles,
      hint: this.hint,
      advance: this.advanceStep
    });
  }

  private advanceStep = (): void => {
    this.currentStep()?.exit();
    if (this.stepIndex < this.steps.length - 1) {
      this.stepIndex++;
      this.enterCurrentStep();
    }
  };

  private currentStep(): DishStep | undefined {
    return this.steps[this.stepIndex];
  }

  public update(dt: number): void {
    this.time += dt;
    this.currentStep()?.update(dt);
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawKitchenBackground(ctx, this.viewport);

    this.currentStep()?.render(ctx);

    drawStepProgressBar(ctx, this.stepIndex, this.steps.length);
    drawHomeButton(ctx, HOME_BTN.x, HOME_BTN.y, HOME_BTN.r);

    const step = this.currentStep();
    if (step && step.isReadyToAdvance()) {
      const icon = step.getNextButtonIcon?.() ?? 'arrow';
      drawNextButton(ctx, NEXT_BTN.x, NEXT_BTN.y, NEXT_BTN.r, this.time, icon);
    }
  }

  public onPointerDown(p: PointerState): void {
    if (hitTestCircle(HOME_BTN, p.x, p.y, 4)) {
      audio.playPop(0.9);
      this.onGoHome();
      return;
    }

    const step = this.currentStep();
    if (step && step.isReadyToAdvance() && hitTestCircle(NEXT_BTN, p.x, p.y, 12)) {
      audio.playPop(1.2);
      if (step.onBeforeAdvance?.(this.advanceStep)) {
        return;
      }
      this.advanceStep();
      return;
    }

    step?.onPointerDown(p);
  }

  public onPointerMove(p: PointerState): void {
    this.currentStep()?.onPointerMove(p);
  }

  public onPointerUp(p: PointerState): void {
    this.currentStep()?.onPointerUp(p);
  }
}
