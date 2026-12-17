import { audio } from '../../engine/audio';
import {
  END_HOME_BTN,
  END_REPLAY_BTN,
  HomeHoldButton,
  drawEndDishButtons,
  hitTestCircle
} from '../../engine/drawing';
import { IdleHint } from '../../engine/hint';
import { PointerState } from '../../engine/input';
import { ParticleSystem } from '../../engine/particles';
import { Scene } from '../../engine/scene';
import { VIRTUAL_WIDTH, Viewport } from '../../engine/viewport';
import {
  drawAnimal,
  drawBackdrop,
  drawDecoy,
  drawFlashlightOverlay,
  drawHideSeekIcon,
  drawHider,
  drawModeCards,
  drawSpotProp
} from './hideAndSeekRenderer';
import {
  ALL_ANIMALS,
  ALL_SPOTS,
  ALL_VEHICLES,
  CelebrateFriend,
  DecoyEntity,
  DecoyKind,
  HIDER_COLORS,
  HiderKind,
  HideSeekMode,
  HidingSpot,
  MODE_CARDS,
  RoundPhase,
  ShuffleMove,
  isVehicleHider
} from './hideAndSeekTypes';

export { drawAnimal, drawHideSeekIcon };
export type { AnimalKind } from './hideAndSeekTypes';

interface FlyingPop {
  hider: HiderKind;
  x: number;
  y: number;
  isTarget: boolean;
  age: number;
}

function shuffleCopy<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export class HideAndSeekScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onBack: () => void;
  private readonly homeButton: HomeHoldButton;

  private mode: HideSeekMode = 'classic';
  private phase: RoundPhase = 'mode_pick';
  private phaseTimer = 0;
  private time = 0;

  private modePress: Record<HideSeekMode, number> = {
    classic: 0,
    night: 0,
    double: 0,
    vehicles: 0
  };

  private spots: HidingSpot[] = [];
  private roundIndex = 0;
  private roundTargets: HiderKind[][] = [];
  private roundOccupants: { hider: HiderKind; spotId: number; isTarget: boolean }[] = [];
  private fakeHopSpotId: number | null = null;
  private completedRounds = 0;
  private wrongTapsInRound = 0;

  private shuffleStepsRemaining = 0;
  private shuffleStepDuration = 0.65;
  private activeMoves: ShuffleMove[] = [];

  private swipeSpotId: number | null = null;
  private swipeAccum = 0;
  private lastSwipeX = 0;
  private lastSwipeY = 0;

  private lightX = 640;
  private lightY = 360;
  private nightFade = 0;
  private pointerMaxDrag = 0;
  private nightHasDragged = false;
  private pointerDownPos: { x: number; y: number } | null = null;

  private decoys: DecoyEntity[] = [];
  private poppedEntities: FlyingPop[] = [];
  private celebrateFriends: CelebrateFriend[] = [];
  private clouds: { x: number; y: number; scale: number; speed: number }[] = [];

  constructor(
    viewport: Viewport,
    particles: ParticleSystem,
    hint: IdleHint,
    onBack: () => void
  ) {
    this.viewport = viewport;
    this.particles = particles;
    this.hint = hint;
    this.onBack = onBack;
    this.homeButton = new HomeHoldButton(() => this.handleHomePress());
  }

  private handleHomePress(): void {
    this.homeButton.reset();
    if (this.phase === 'mode_pick') {
      this.onBack();
    } else {
      this.enterModePicker();
    }
  }

  public enter(): void {
    this.time = 0;
    this.clouds = [
      { x: 220, y: 95, scale: 0.9, speed: 12 },
      { x: 690, y: 78, scale: 1.15, speed: 9 },
      { x: 1090, y: 112, scale: 0.8, speed: 15 }
    ];
    this.enterModePicker();
  }

  private enterModePicker(): void {
    this.phase = 'mode_pick';
    this.phaseTimer = 0;
    this.homeButton.reset();
    this.particles.clear();
    this.decoys = [];
    this.poppedEntities = [];
    this.hint.setEnabled(true);
    this.hint.setConfig({ mode: 'tap', x1: MODE_CARDS[0].x, y1: MODE_CARDS[0].y });
  }

  public exit(): void {
    this.hint.setEnabled(false);
    this.hint.setConfig(null);
  }

  private startMode(selectedMode: HideSeekMode): void {
    this.mode = selectedMode;
    this.completedRounds = 0;
    this.nightHasDragged = false;
    this.decoys = [];
    this.poppedEntities = [];
    this.particles.clear();
    this.hint.setEnabled(false);
    this.hint.setConfig(null);

    this.roundTargets = [];
    if (selectedMode === 'classic') {
      const picks = shuffleCopy(ALL_ANIMALS).slice(0, 5);
      for (const a of picks) this.roundTargets.push([a]);
    } else if (selectedMode === 'night') {
      for (let r = 0; r < 5; r++) {
        const count = r < 3 ? 2 : 3;
        this.roundTargets.push(shuffleCopy(ALL_ANIMALS).slice(0, count));
      }
    } else if (selectedMode === 'double') {
      for (let r = 0; r < 5; r++) {
        this.roundTargets.push(shuffleCopy(ALL_ANIMALS).slice(0, 2));
      }
    } else {
      const picks = shuffleCopy(ALL_VEHICLES).slice(0, 5);
      for (const v of picks) this.roundTargets.push([v]);
    }

    this.startRound(0);
  }

  private createSpotsForMode(): HidingSpot[] {
    if (this.mode === 'classic') {
      const chosenSpots = shuffleCopy(ALL_SPOTS).slice(0, 6);
      const layout = [
        { x: 250, y: 260 },
        { x: 640, y: 255 },
        { x: 1030, y: 260 },
        { x: 290, y: 465 },
        { x: 640, y: 465 },
        { x: 990, y: 465 }
      ];
      return layout.map((pos, idx) => ({
        id: idx,
        kind: chosenSpots[idx],
        x: pos.x,
        y: pos.y,
        r: 90,
        checked: false,
        shakeAnim: 0,
        peekLevel: 0,
        occupant: null,
        isTarget: false,
        found: false,
        litGlow: 0,
        clueSoundCooldown: 0
      }));
    }

    const chosenSpots = shuffleCopy(ALL_SPOTS);
    const cols = [200, 495, 785, 1080];
    const rows = [252, 468];
    const spots: HidingSpot[] = [];
    for (let i = 0; i < 8; i++) {
      spots.push({
        id: i,
        kind: chosenSpots[i],
        x: cols[i % 4],
        y: rows[Math.floor(i / 4)],
        r: 78,
        checked: false,
        shakeAnim: 0,
        peekLevel: 0,
        occupant: null,
        isTarget: false,
        found: false,
        litGlow: 0,
        clueSoundCooldown: 0
      });
    }
    return spots;
  }

  private startRound(index: number): void {
    this.roundIndex = index;
    this.phase = 'intro';
    this.phaseTimer = 0;
    this.wrongTapsInRound = 0;
    this.swipeSpotId = null;
    this.swipeAccum = 0;
    this.poppedEntities = [];
    this.activeMoves = [];
    this.lightX = 640;
    this.lightY = 360;
    this.nightFade = 0;
    this.pointerMaxDrag = 0;

    this.spots = this.createSpotsForMode();
    const targets = this.roundTargets[index];
    const spotIndices = shuffleCopy(this.spots.map((_, i) => i));

    this.roundOccupants = [];
    let cursor = 0;
    for (const target of targets) {
      const spotId = spotIndices[cursor++];
      this.spots[spotId].occupant = target;
      this.spots[spotId].isTarget = true;
      this.roundOccupants.push({ hider: target, spotId, isTarget: true });
    }

    // In Vehicles mode, also hide decoy vehicles inside other spots!
    if (this.mode === 'vehicles') {
      const decoyCount = index < 2 ? 1 : 2;
      const decoyPool = shuffleCopy(ALL_VEHICLES.filter((v) => !targets.includes(v)));
      for (let d = 0; d < decoyCount; d++) {
        const spotId = spotIndices[cursor++];
        const decoyVehicle = decoyPool[d];
        this.spots[spotId].occupant = decoyVehicle;
        this.spots[spotId].isTarget = false;
        this.roundOccupants.push({ hider: decoyVehicle, spotId, isTarget: false });
      }
    }

    // Classic mode rounds 3-4: add an initial fake-out spot before hopping to real target
    this.fakeHopSpotId =
      this.mode === 'classic' && index >= 3 ? spotIndices[cursor++] : null;

    if (isVehicleHider(targets[0])) {
      audio.playHonk();
    } else {
      audio.playChirp(0.95 + index * 0.08);
    }
  }

  private scheduleShuffleStep(): void {
    const n = this.spots.length;
    const perm = shuffleCopy(this.spots.map((_, i) => i));
    this.activeMoves = [];

    // Mix 3-way triangle carousels from round 1 onward (in 6-spot: two 3-cycles or 3-cycle + swap; in 8-spot: 3-cycle + 2 swaps or 4 pairs)
    const useTriangle = this.roundIndex >= 1 && Math.random() < 0.65;
    let idx = 0;

    if (useTriangle && n >= 6) {
      const a = perm[0];
      const b = perm[1];
      const c = perm[2];
      this.activeMoves.push(
        {
          spotIdx: a,
          fromX: this.spots[a].x,
          fromY: this.spots[a].y,
          toX: this.spots[b].x,
          toY: this.spots[b].y,
          arcDir: 1
        },
        {
          spotIdx: b,
          fromX: this.spots[b].x,
          fromY: this.spots[b].y,
          toX: this.spots[c].x,
          toY: this.spots[c].y,
          arcDir: -1
        },
        {
          spotIdx: c,
          fromX: this.spots[c].x,
          fromY: this.spots[c].y,
          toX: this.spots[a].x,
          toY: this.spots[a].y,
          arcDir: 1
        }
      );
      idx = 3;
      // If 6 spots remain -> another 3-cycle on remaining 3!
      if (n === 6) {
        const d = perm[3];
        const e = perm[4];
        const f = perm[5];
        this.activeMoves.push(
          {
            spotIdx: d,
            fromX: this.spots[d].x,
            fromY: this.spots[d].y,
            toX: this.spots[e].x,
            toY: this.spots[e].y,
            arcDir: -1
          },
          {
            spotIdx: e,
            fromX: this.spots[e].x,
            fromY: this.spots[e].y,
            toX: this.spots[f].x,
            toY: this.spots[f].y,
            arcDir: 1
          },
          {
            spotIdx: f,
            fromX: this.spots[f].x,
            fromY: this.spots[f].y,
            toX: this.spots[d].x,
            toY: this.spots[d].y,
            arcDir: -1
          }
        );
        idx = 6;
      } else if (n === 8) {
        // One more 3-cycle + 1 pair = 8 spots all moving!
        const d = perm[3];
        const e = perm[4];
        const f = perm[5];
        const g = perm[6];
        const h = perm[7];
        this.activeMoves.push(
          {
            spotIdx: d,
            fromX: this.spots[d].x,
            fromY: this.spots[d].y,
            toX: this.spots[e].x,
            toY: this.spots[e].y,
            arcDir: -1
          },
          {
            spotIdx: e,
            fromX: this.spots[e].x,
            fromY: this.spots[e].y,
            toX: this.spots[f].x,
            toY: this.spots[f].y,
            arcDir: 1
          },
          {
            spotIdx: f,
            fromX: this.spots[f].x,
            fromY: this.spots[f].y,
            toX: this.spots[d].x,
            toY: this.spots[d].y,
            arcDir: -1
          },
          {
            spotIdx: g,
            fromX: this.spots[g].x,
            fromY: this.spots[g].y,
            toX: this.spots[h].x,
            toY: this.spots[h].y,
            arcDir: 1
          },
          {
            spotIdx: h,
            fromX: this.spots[h].x,
            fromY: this.spots[h].y,
            toX: this.spots[g].x,
            toY: this.spots[g].y,
            arcDir: -1
          }
        );
        idx = 8;
      }
    }

    // Standard pairwise swaps for remaining (or full-board 2-swaps)
    for (; idx + 1 < n; idx += 2) {
      const a = perm[idx];
      const b = perm[idx + 1];
      const dir = (idx / 2) % 2 === 0 ? 1 : -1;
      this.activeMoves.push(
        {
          spotIdx: a,
          fromX: this.spots[a].x,
          fromY: this.spots[a].y,
          toX: this.spots[b].x,
          toY: this.spots[b].y,
          arcDir: dir
        },
        {
          spotIdx: b,
          fromX: this.spots[b].x,
          fromY: this.spots[b].y,
          toX: this.spots[a].x,
          toY: this.spots[a].y,
          arcDir: -dir
        }
      );
    }

    this.phaseTimer = 0;
    audio.playFlip();
  }

  private beginShufflePhase(): void {
    const config: Record<HideSeekMode, { steps: number[]; durations: number[] }> = {
      classic: { steps: [3, 4, 5, 6, 7], durations: [0.7, 0.62, 0.54, 0.46, 0.4] },
      night: { steps: [2, 3, 4, 4, 5], durations: [0.72, 0.64, 0.56, 0.5, 0.44] },
      double: { steps: [3, 4, 5, 6, 7], durations: [0.66, 0.58, 0.52, 0.46, 0.4] },
      vehicles: { steps: [4, 5, 6, 7, 8], durations: [0.6, 0.52, 0.46, 0.4, 0.36] }
    };
    const c = config[this.mode];
    this.shuffleStepsRemaining = c.steps[this.roundIndex] ?? 6;
    this.shuffleStepDuration = c.durations[this.roundIndex] ?? 0.42;
    this.phase = 'shuffling';
    this.scheduleShuffleStep();
  }

  private spawnDecoy(spot: HidingSpot): void {
    const kinds: DecoyKind[] =
      this.mode === 'night'
        ? ['firefly']
        : ['butterfly', 'ladybug', 'apple', 'bird'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const vx = kind === 'apple' ? (Math.random() < 0.5 ? -85 : 85) : (Math.random() - 0.5) * 90;
    const vy = kind === 'apple' ? -130 : -110 - Math.random() * 55;
    this.decoys.push({
      kind,
      x: spot.x,
      y: spot.y - 24,
      vx,
      vy,
      life: 1.5,
      maxLife: 1.5,
      phase: Math.random() * Math.PI * 2
    });
  }

  private revealTargetSpot(spot: HidingSpot): void {
    if (!spot.occupant || spot.found) return;
    spot.found = true;
    spot.peekLevel = 2;
    spot.shakeAnim = 1;
    this.swipeSpotId = null;

    this.poppedEntities.push({
      hider: spot.occupant,
      x: spot.x,
      y: spot.y - 20,
      isTarget: true,
      age: 0
    });

    if (isVehicleHider(spot.occupant)) {
      audio.playHonk();
    } else {
      audio.playChirp(1.1 + this.roundIndex * 0.08);
    }
    audio.playDing();
    this.particles.confetti(spot.x, spot.y - 30, 26);

    const allTargetsFound = this.spots.every((s) => !s.isTarget || s.found);
    if (allTargetsFound) {
      this.completedRounds++;
      if (this.wrongTapsInRound === 0) {
        this.particles.burst(VIRTUAL_WIDTH / 2, 160, 24, ['#FFD54F', '#FFF59D', '#FFFFFF'], {
          shape: 'star',
          minSpeed: 100,
          maxSpeed: 280
        });
      }
      this.phase = 'round_clear';
      this.phaseTimer = 0;
    }
  }

  private startCelebration(): void {
    this.phase = 'celebrate';
    this.phaseTimer = 0;
    audio.playFanfare();
    this.particles.confetti(VIRTUAL_WIDTH / 2, 260, 74);

    // Pick 5 representative friends from this mode's rounds
    const unique: HiderKind[] = [];
    for (const roundList of this.roundTargets) {
      for (const h of roundList) {
        if (!unique.includes(h) && unique.length < 5) unique.push(h);
      }
    }
    const coords = [
      { x: 240, y: 270 },
      { x: 440, y: 235 },
      { x: 640, y: 220 },
      { x: 840, y: 235 },
      { x: 1040, y: 270 }
    ];
    this.celebrateFriends = unique.map((hider, idx) => ({
      hider,
      x: coords[idx].x,
      y: coords[idx].y,
      bounce: 1,
      phase: idx * 0.9
    }));
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);
    this.particles.update(dt);
    this.hint.update(dt);

    for (const m of Object.keys(this.modePress) as HideSeekMode[]) {
      if (this.modePress[m] > 0) {
        this.modePress[m] = Math.max(0, this.modePress[m] - dt * 5);
      }
    }

    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > VIRTUAL_WIDTH + 180) c.x = -180;
    }

    for (const spot of this.spots) {
      if (spot.shakeAnim > 0) spot.shakeAnim = Math.max(0, spot.shakeAnim - dt * 2.6);
    }

    for (const pop of this.poppedEntities) {
      pop.age += dt;
    }

    for (let i = this.decoys.length - 1; i >= 0; i--) {
      const d = this.decoys[i];
      d.life -= dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.kind === 'apple' || d.kind === 'ladybug') {
        d.vy += 320 * dt;
      } else {
        d.x += Math.sin(this.time * 7 + d.phase) * 45 * dt;
      }
      if (d.life <= 0) this.decoys.splice(i, 1);
    }

    if (this.phase === 'mode_pick') return;

    this.phaseTimer += dt;

    if (this.mode === 'night') {
      if (this.phase === 'searching') {
        this.nightFade = Math.min(1, this.nightFade + dt * 2.4);
        for (const spot of this.spots) {
          spot.clueSoundCooldown = Math.max(0, spot.clueSoundCooldown - dt);
          const isLit = Math.hypot(this.lightX - spot.x, this.lightY - spot.y) <= 178;
          const prevGlow = spot.litGlow;
          spot.litGlow = isLit
            ? Math.min(1, spot.litGlow + dt * 6.5)
            : Math.max(0, spot.litGlow - dt * 4.5);

          if (
            spot.isTarget &&
            !spot.found &&
            prevGlow < 0.45 &&
            spot.litGlow >= 0.45 &&
            spot.clueSoundCooldown <= 0
          ) {
            spot.shakeAnim = Math.max(spot.shakeAnim, 0.72);
            audio.playChirp(1.18);
            spot.clueSoundCooldown = 1.8;
          }
        }
      } else {
        this.nightFade = Math.max(0, this.nightFade - dt * 2.8);
        for (const spot of this.spots) {
          spot.litGlow = Math.max(0, spot.litGlow - dt * 4.5);
        }
      }
    }

    if (this.phase === 'intro') {
      const dur = this.mode === 'classic' ? 0.95 : 1.15;
      if (this.phaseTimer >= dur) {
        if (this.mode === 'night') {
          this.phase = 'searching';
          this.phaseTimer = 0;
          audio.playPop(0.85);
          if (this.roundIndex === 0 && !this.nightHasDragged) {
            this.hint.setEnabled(true);
            this.hint.setConfig({ mode: 'drag', x1: 520, y1: 360, x2: 760, y2: 360 });
          }
        } else {
          this.phase = 'hiding';
          this.phaseTimer = 0;
        }
      }
      return;
    }

    if (this.phase === 'hiding') {
      const dur = this.fakeHopSpotId !== null ? 1.25 : this.roundIndex <= 1 ? 0.95 : 0.7;
      if (this.phaseTimer >= dur) {
        for (const occ of this.roundOccupants) {
          const spot = this.spots[occ.spotId];
          spot.shakeAnim = 0.85;
          this.particles.burst(spot.x, spot.y - 10, 10, ['#66BB6A', '#FFD54F'], {
            shape: 'circle',
            minSpeed: 50,
            maxSpeed: 150
          });
        }
        audio.playPop(1.1);
        this.phase = 'pre_shuffle';
        this.phaseTimer = 0;
      }
      return;
    }

    if (this.phase === 'pre_shuffle') {
      if (this.phaseTimer >= 2.0) {
        this.beginShufflePhase();
      }
      return;
    }

    if (this.phase === 'shuffling' && this.activeMoves.length > 0) {
      const t = Math.min(1, this.phaseTimer / this.shuffleStepDuration);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const arc = Math.sin(t * Math.PI) * 52;

      for (const mv of this.activeMoves) {
        const spot = this.spots[mv.spotIdx];
        spot.x = mv.fromX + (mv.toX - mv.fromX) * ease;
        spot.y = mv.fromY + (mv.toY - mv.fromY) * ease - arc * mv.arcDir;
      }

      if (t >= 1) {
        for (const mv of this.activeMoves) {
          this.spots[mv.spotIdx].x = mv.toX;
          this.spots[mv.spotIdx].y = mv.toY;
        }
        this.shuffleStepsRemaining--;
        if (this.shuffleStepsRemaining > 0) {
          this.scheduleShuffleStep();
        } else {
          this.activeMoves = [];
          this.phase = 'searching';
          this.phaseTimer = 0;
        }
      }
      return;
    }

    if (this.phase === 'round_clear') {
      if (this.phaseTimer >= 1.35) {
        if (this.roundIndex + 1 < this.roundTargets.length) {
          this.startRound(this.roundIndex + 1);
        } else {
          this.startCelebration();
        }
      }
      return;
    }

    if (this.phase === 'celebrate') {
      for (const f of this.celebrateFriends) {
        if (f.bounce > 0) f.bounce = Math.max(0, f.bounce - dt * 2.5);
      }
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.homeButton.onPointerDown(p)) return;
    this.hint.notifyActivity();

    if (this.phase === 'mode_pick') {
      for (const c of MODE_CARDS) {
        if (
          p.x >= c.x - c.w * 0.5 &&
          p.x <= c.x + c.w * 0.5 &&
          p.y >= c.y - c.h * 0.5 &&
          p.y <= c.y + c.h * 0.5
        ) {
          this.modePress[c.id] = 1;
          audio.playPop(1.2);
          this.startMode(c.id);
          return;
        }
      }
      return;
    }

    if (this.phase === 'celebrate') {
      if (hitTestCircle(END_REPLAY_BTN, p.x, p.y)) {
        audio.playPop(1.2);
        this.startMode(this.mode);
        return;
      }
      if (hitTestCircle(END_HOME_BTN, p.x, p.y)) {
        audio.playPop(1.0);
        this.enterModePicker();
        return;
      }
      for (const f of this.celebrateFriends) {
        if (Math.hypot(p.x - f.x, p.y - f.y) <= 68) {
          f.bounce = 1;
          if (isVehicleHider(f.hider)) audio.playHonk();
          else audio.playChirp(1.05);
          this.particles.burst(f.x, f.y - 35, 8, ['#FFD54F', '#FF80AB'], {
            shape: 'heart',
            minSpeed: 50,
            maxSpeed: 150
          });
          return;
        }
      }
      return;
    }

    if (this.phase !== 'searching') return;

    this.pointerDownPos = { x: p.x, y: p.y };
    this.pointerMaxDrag = 0;
    if (this.mode === 'night') {
      this.lightX = p.x;
      this.lightY = p.y;
      return;
    }

    this.handleSpotTap(p.x, p.y, false);
  }

  private handleSpotTap(x: number, y: number, instantRevealIfLit: boolean): void {
    const hitPad = this.mode === 'classic' ? 20 : 14;
    for (const spot of this.spots) {
      const dx = x - spot.x;
      const dy = y - spot.y;
      if (dx * dx + dy * dy > (spot.r + hitPad) * (spot.r + hitPad)) continue;

      if (spot.isTarget && !spot.found) {
        if (instantRevealIfLit && spot.litGlow >= 0.35) {
          this.revealTargetSpot(spot);
          return;
        }
        if (spot.peekLevel === 0) {
          spot.peekLevel = 1;
          spot.shakeAnim = 1;
          this.swipeSpotId = spot.id;
          this.swipeAccum = 0;
          this.lastSwipeX = x;
          this.lastSwipeY = y;
          audio.playPop(1.1);
          if (spot.occupant && isVehicleHider(spot.occupant)) audio.playHonk();
          else audio.playChirp(1.05);
          this.particles.burst(spot.x, spot.y - 25, 14, ['#66BB6A', '#FFD54F', '#FFF59D'], {
            shape: 'star',
            minSpeed: 70,
            maxSpeed: 210
          });
        } else {
          this.revealTargetSpot(spot);
        }
        return;
      }

      // Spot holds a decoy vehicle!
      if (!spot.isTarget && spot.occupant && !spot.found) {
        spot.found = true;
        spot.checked = true;
        spot.shakeAnim = 1;
        this.wrongTapsInRound++;
        this.poppedEntities.push({
          hider: spot.occupant,
          x: spot.x,
          y: spot.y - 16,
          isTarget: false,
          age: 0
        });
        audio.playHonk();
        this.particles.burst(spot.x, spot.y - 16, 10, ['#FFCC80', '#CFD8DC'], {
          shape: 'circle',
          minSpeed: 50,
          maxSpeed: 150
        });
        return;
      }

      // Empty spot
      if (!spot.checked && !spot.found) {
        spot.checked = true;
        spot.shakeAnim = 0.85;
        this.wrongTapsInRound++;
        audio.playBubble();
        this.spawnDecoy(spot);
        this.particles.burst(spot.x, spot.y - 16, 10, ['#FFFFFF', '#AED581'], {
          shape: 'circle',
          minSpeed: 50,
          maxSpeed: 150
        });
      }
      return;
    }
  }

  public onPointerMove(p: PointerState): void {
    this.homeButton.onPointerMove(p);
    if (this.phase !== 'searching' || !p.isDown) return;

    if (this.mode === 'night') {
      this.lightX = p.x;
      this.lightY = p.y;
      if (this.pointerDownPos) {
        const d = Math.hypot(p.x - this.pointerDownPos.x, p.y - this.pointerDownPos.y);
        this.pointerMaxDrag = Math.max(this.pointerMaxDrag, d);
        if (this.pointerMaxDrag >= 28) {
          this.nightHasDragged = true;
          this.hint.setEnabled(false);
          this.hint.setConfig(null);
        }
      }
    }

    if (this.swipeSpotId !== null && this.pointerDownPos) {
      const spot = this.spots[this.swipeSpotId];
      if (spot && spot.peekLevel === 1 && !spot.found) {
        const dist = Math.hypot(p.x - spot.x, p.y - spot.y);
        if (dist <= spot.r + 36) {
          this.swipeAccum += Math.hypot(p.x - this.lastSwipeX, p.y - this.lastSwipeY);
          this.lastSwipeX = p.x;
          this.lastSwipeY = p.y;
          if (this.swipeAccum >= 38) {
            this.revealTargetSpot(spot);
          }
        }
      }
    }
  }

  public onPointerUp(p: PointerState): void {
    this.homeButton.onPointerUp(p);
    if (
      this.mode === 'night' &&
      this.phase === 'searching' &&
      this.pointerDownPos &&
      this.pointerMaxDrag < 28
    ) {
      this.handleSpotTap(p.x, p.y, true);
    }
    this.swipeSpotId = null;
    this.pointerDownPos = null;
    this.pointerMaxDrag = 0;
  }

  private drawTopProgress(ctx: CanvasRenderingContext2D): void {
    const startX = VIRTUAL_WIDTH / 2 - 120;
    const y = 54;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = this.mode === 'night' ? '#7986CB' : '#73B94E';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(startX - 42, y - 32, 324, 64, 32);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 5; i++) {
      const cx = startX + i * 60;
      const isDone = i < this.completedRounds;
      const isActive = i === this.roundIndex && this.phase !== 'celebrate';
      const targets = this.roundTargets[i] ?? [];

      if (isActive) {
        const pulseR = 26 + Math.sin(this.time * 6) * 2.5;
        ctx.beginPath();
        ctx.arc(cx, y, pulseR, 0, Math.PI * 2);
        ctx.strokeStyle = '#FFB300';
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(cx, y, 22, 0, Math.PI * 2);
      ctx.fillStyle = isDone
        ? HIDER_COLORS[targets[0] ?? 'teddy']
        : isActive
          ? '#FFF6D6'
          : '#E2ECE2';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = isDone || isActive ? '#FFFFFF' : '#B7C9B4';
      ctx.stroke();

      if ((isDone || isActive) && targets.length > 0) {
        if (targets.length === 1) {
          drawHider(ctx, targets[0], cx, y + 1, 0.34);
        } else if (targets.length === 2) {
          drawHider(ctx, targets[0], cx - 9, y, 0.23);
          drawHider(ctx, targets[1], cx + 9, y + 2, 0.23);
        } else {
          drawHider(ctx, targets[0], cx - 9, y - 6, 0.19);
          drawHider(ctx, targets[1], cx + 9, y - 6, 0.19);
          drawHider(ctx, targets[2], cx, y + 9, 0.19);
        }
      } else {
        ctx.fillStyle = '#99AD96';
        ctx.beginPath();
        ctx.arc(cx, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  public render(ctx: CanvasRenderingContext2D): void {
    const displayMode: HideSeekMode = this.phase === 'mode_pick' ? 'classic' : this.mode;
    drawBackdrop(ctx, this.viewport, displayMode, this.time, this.clouds);

    if (this.phase === 'mode_pick') {
      drawModeCards(ctx, MODE_CARDS, this.time, this.modePress);
      this.hint.render(ctx);
      this.homeButton.render(ctx);
      return;
    }

    if (this.phase === 'celebrate') {
      this.drawTopProgress(ctx);
      for (const f of this.celebrateFriends) {
        const b = Math.sin(f.bounce * Math.PI) * 26;
        const bob = Math.sin(this.time * 3.2 + f.phase) * 5;
        drawHider(ctx, f.hider, f.x, f.y - b + bob, 1.1);
      }
      this.particles.render(ctx);
      drawEndDishButtons(ctx, this.time, (c, x, y, r) => {
        drawHideSeekIcon(c, x, y, r * 0.9);
      });
      this.homeButton.render(ctx);
      return;
    }

    const spotScale = this.mode === 'classic' ? 1 : 0.86;
    const isNightMode = this.mode === 'night';
    for (const spot of this.spots) {
      drawSpotProp(ctx, spot, this.time, spotScale, isNightMode);
    }

    for (const d of this.decoys) {
      drawDecoy(ctx, d, this.time);
    }

    // Popped-out targets & decoy vehicles
    for (const pop of this.poppedEntities) {
      const popIn = Math.min(1, pop.age * 4.5);
      const hop = Math.abs(Math.sin(pop.age * 7)) * (pop.isTarget ? 18 : 8);
      ctx.save();
      if (!pop.isTarget) {
        ctx.globalAlpha = Math.max(0.45, 1 - pop.age * 0.35);
      }
      drawHider(
        ctx,
        pop.hider,
        pop.x,
        pop.y - hop,
        (pop.isTarget ? 1.2 : 0.92) * popIn
      );
      ctx.restore();
    }

    // Render intro / hiding trajectories
    if (this.phase === 'intro') {
      const count = this.roundOccupants.length;
      for (let i = 0; i < count; i++) {
        const occ = this.roundOccupants[i];
        const spread = count === 1 ? 0 : count === 2 ? (i === 0 ? -135 : 135) : (i - 1) * 185;
        const waveY = Math.abs(Math.sin(this.time * 7 + i)) * 18;
        ctx.save();
        if (!occ.isTarget) ctx.globalAlpha = 0.85;
        drawHider(
          ctx,
          occ.hider,
          VIRTUAL_WIDTH / 2 + spread,
          355 - waveY,
          count === 1 ? 1.42 : occ.isTarget ? 1.24 : 1.02
        );
        ctx.restore();
      }
    } else if (this.phase === 'hiding') {
      const dur = this.fakeHopSpotId !== null ? 1.25 : this.roundIndex <= 1 ? 0.95 : 0.7;
      const rawT = Math.min(1, this.phaseTimer / dur);
      const count = this.roundOccupants.length;

      for (let i = 0; i < count; i++) {
        const occ = this.roundOccupants[i];
        const spread = count === 1 ? 0 : count === 2 ? (i === 0 ? -135 : 135) : (i - 1) * 185;
        const startX = VIRTUAL_WIDTH / 2 + spread;
        const startY = 355;
        const target = this.spots[occ.spotId];

        let ax: number;
        let ay: number;
        let scale: number;

        if (occ.isTarget && this.fakeHopSpotId !== null) {
          const fakeSpot = this.spots[this.fakeHopSpotId];
          if (rawT < 0.55) {
            const sub = rawT / 0.55;
            const ease = 1 - Math.pow(1 - sub, 2);
            ax = startX + (fakeSpot.x - startX) * ease;
            ay = startY + (fakeSpot.y - startY) * ease - Math.sin(sub * Math.PI) * 105;
            scale = 1.42 - 0.8 * ease;
          } else {
            const sub = (rawT - 0.55) / 0.45;
            const ease = sub < 0.5 ? 2 * sub * sub : 1 - Math.pow(-2 * sub + 2, 2) / 2;
            ax = fakeSpot.x + (target.x - fakeSpot.x) * ease;
            ay = fakeSpot.y + (target.y - fakeSpot.y) * ease - Math.sin(sub * Math.PI) * 95;
            scale = 0.62 + Math.sin(sub * Math.PI) * 0.35;
          }
        } else {
          const ease = 1 - Math.pow(1 - rawT, 2);
          ax = startX + (target.x - startX) * ease;
          ay = startY + (target.y - startY) * ease - Math.sin(rawT * Math.PI) * 110;
          scale = (count === 1 ? 1.42 : 1.2) - 0.75 * ease;
        }

        drawHider(ctx, occ.hider, ax, ay, scale);
      }
    } else if (this.phase === 'pre_shuffle' && this.phaseTimer < 0.9) {
      const alpha = Math.max(0, 1 - this.phaseTimer / 0.9);
      const pulse = 84 + Math.sin(this.phaseTimer * 9) * 6;
      for (const occ of this.roundOccupants) {
        const spot = this.spots[occ.spotId];
        ctx.save();
        ctx.strokeStyle = `rgba(255, 213, 79, ${alpha * 0.85})`;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Night Flashlight darkness overlay during night search (smooth fade in/out)
    if (this.mode === 'night' && this.nightFade > 0.01) {
      drawFlashlightOverlay(
        ctx,
        this.viewport,
        this.lightX,
        this.lightY,
        200,
        this.nightFade * 0.95,
        this.time
      );
    }

    this.drawTopProgress(ctx);
    this.particles.render(ctx);
    if (this.mode === 'night' && this.phase === 'searching') {
      this.hint.render(ctx);
    }
    this.homeButton.render(ctx);
  }
}
