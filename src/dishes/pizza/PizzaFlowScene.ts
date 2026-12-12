import { audio } from '../../engine/audio';
import {
  drawKitchenBackground,
  drawNextButton,
  drawStepProgressBar,
  hitTestCircle,
  HomeHoldButton
} from '../../engine/drawing';
import { IdleHint } from '../../engine/hint';
import { PointerState } from '../../engine/input';
import { ParticleSystem } from '../../engine/particles';
import { Scene } from '../../engine/scene';
import { Viewport } from '../../engine/viewport';
import { GenericChopStep } from '../shared/GenericChopStep';
import { BakeStep } from './BakeStep';
import { DoughStep } from './DoughStep';
import { EatStep } from './EatStep';
import { drawSlicedIngredient, drawWholeIngredient } from './pizzaRenderer';
import { PizzaState, TOPPING_LIST, ToppingType } from './pizzaState';
import { PizzaStep } from './PizzaStep';
import { SauceStep } from './SauceStep';
import { ToppingStep } from './ToppingStep';

const NEXT_BTN = { x: 1180, y: 615, r: 58 };

const CHOP_COLORS: Record<ToppingType, string[]> = {
  pepperoni: ['#D83B2E', '#F7C9B6'],
  tomato: ['#EF473A', '#FF7A6B', '#FFE28A'],
  cheese: ['#FFD15C', '#FFE28A'],
  mushroom: ['#EFE1D1', '#D7B99D'],
  olive: ['#2D3142', '#7D8296']
};

export class PizzaFlowScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onGoHome: () => void;
  private readonly homeButton: HomeHoldButton;

  private readonly state = new PizzaState();
  private steps: PizzaStep[] = [];
  private stepIndex = 0;
  private time = 0;

  constructor(
    viewport: Viewport,
    particles: ParticleSystem,
    hint: IdleHint,
    onGoHome: () => void
  ) {
    this.viewport = viewport;
    this.particles = particles;
    this.hint = hint;
    this.onGoHome = onGoHome;
    this.homeButton = new HomeHoldButton(onGoHome);
  }

  public enter(): void {
    this.homeButton.reset();
    this.restartFlow();
  }

  public exit(): void {
    this.homeButton.reset();
    this.currentStep()?.exit();
    this.hint.setConfig(null);
  }

  private restartFlow = (): void => {
    this.currentStep()?.exit();
    this.state.reset();
    this.particles.clear();
    this.time = 0;
    this.stepIndex = 0;

    const chopStep = new GenericChopStep({
      items: TOPPING_LIST.map((type) => ({
        id: type,
        particleColors: CHOP_COLORS[type],
        drawWhole: (ctx, x, y, s) => drawWholeIngredient(ctx, type, x, y, s),
        drawSlice: (ctx, x, y, s, rot) => drawSlicedIngredient(ctx, type, x, y, s, rot)
      })),
      onSliceCut: (id) => {
        this.state.choppedCounts[id as ToppingType]++;
      }
    });

    this.steps = [
      new DoughStep(),
      new SauceStep(),
      chopStep,
      new ToppingStep(),
      new BakeStep(),
      new EatStep(this.restartFlow, this.onGoHome)
    ];
    this.enterCurrentStep();
  };

  private enterCurrentStep(): void {
    this.currentStep()?.enter({
      state: this.state,
      particles: this.particles,
      hint: this.hint,
      advance: this.advanceStep
    });
  }

  private advanceStep = (): void => {
    const curr = this.currentStep();
    curr?.exit();
    if (this.stepIndex < this.steps.length - 1) {
      this.stepIndex++;
      this.enterCurrentStep();
    }
  };

  private currentStep(): PizzaStep | undefined {
    return this.steps[this.stepIndex];
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);
    this.currentStep()?.update(dt);
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawKitchenBackground(ctx, this.viewport);

    this.currentStep()?.render(ctx);

    drawStepProgressBar(ctx, this.stepIndex, this.steps.length);
    this.homeButton.render(ctx);

    const step = this.currentStep();
    if (step && step.isReadyToAdvance()) {
      const icon = step.getNextButtonIcon?.() ?? 'arrow';
      drawNextButton(ctx, NEXT_BTN.x, NEXT_BTN.y, NEXT_BTN.r, this.time, icon);
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.homeButton.onPointerDown(p)) {
      return;
    }

    const step = this.currentStep();
    if (step && step.isReadyToAdvance() && hitTestCircle(NEXT_BTN, p.x, p.y, 12)) {
      audio.playPop(1.2);
      this.advanceStep();
      return;
    }

    step?.onPointerDown(p);
  }

  public onPointerMove(p: PointerState): void {
    if (this.homeButton.onPointerMove(p)) return;
    this.currentStep()?.onPointerMove(p);
  }

  public onPointerUp(p: PointerState): void {
    if (this.homeButton.onPointerUp(p)) return;
    this.currentStep()?.onPointerUp(p);
  }
}
