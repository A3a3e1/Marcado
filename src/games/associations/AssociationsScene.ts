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
import { SpriteKey, getSprite } from '../../engine/sprites';
import { VIRTUAL_WIDTH, Viewport } from '../../engine/viewport';
import {
  drawModeCardBase,
  drawPastelBackdrop,
  drawRoundDots,
  drawSpriteContained,
  shuffleCopy
} from '../shared/gameUi';

type AssocMode = 'food' | 'shadows' | 'habitats';
type ScenePhase = 'mode_pick' | 'playing' | 'round_clear' | 'celebrate';
type HabitatKind = 'sky' | 'ocean' | 'tracks' | 'road' | 'forest' | 'pond';
type FoodIcon = { sprite?: SpriteKey; vector?: 'fish' | 'bone' | 'bug' };

interface TargetSlot {
  pairId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  matched: boolean;
  bounce: number;
  shake: number;
  animalSprite?: SpriteKey;
  shadowSprite?: SpriteKey;
  habitat?: HabitatKind;
  matchedVisual?: MatchItem;
}

interface MatchItem {
  pairId: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  r: number;
  matched: boolean;
  sprite?: SpriteKey;
  vector?: 'fish' | 'bone' | 'bug';
  bounce: number;
}

const MODE_CARDS: { id: AssocMode; x: number; y: number; w: number; h: number; bg: string; border: string; stars: number }[] = [
  { id: 'food', x: 280, y: 365, w: 310, h: 245, bg: '#FFF7EA', border: '#FF9800', stars: 1 },
  { id: 'shadows', x: 640, y: 365, w: 310, h: 245, bg: '#EFF3FF', border: '#5C6BC0', stars: 2 },
  { id: 'habitats', x: 1000, y: 365, w: 310, h: 245, bg: '#EEFAF2', border: '#4CAF50', stars: 2 }
];

const FOOD_PAIRS: { id: string; animal: SpriteKey; food: FoodIcon }[] = [
  { id: 'bunny', animal: 'hide-bunny', food: { sprite: 'ing-carrot' } },
  { id: 'cat', animal: 'hide-cat', food: { sprite: 'assoc-fish', vector: 'fish' } },
  { id: 'puppy', animal: 'hide-puppy', food: { sprite: 'assoc-bone', vector: 'bone' } },
  { id: 'teddy', animal: 'teddy-chef', food: { sprite: 'ing-syrup' } },
  { id: 'frog', animal: 'hide-frog', food: { sprite: 'assoc-bug', vector: 'bug' } },
  { id: 'fox', animal: 'hide-fox', food: { sprite: 'ing-cheese' } }
];

const SHADOW_POOL: SpriteKey[] = [
  'car-firetruck',
  'car-tractor',
  'puzzle-rocket',
  'puzzle-airplane',
  'puzzle-helicopter',
  'puzzle-dino',
  'puzzle-whale',
  'hide-bunny',
  'hide-owl',
  'dish-cake'
];

const HABITAT_DEFS: { kind: HabitatKind; subjects: SpriteKey[] }[] = [
  { kind: 'sky', subjects: ['puzzle-airplane', 'puzzle-helicopter', 'puzzle-rocket'] },
  { kind: 'ocean', subjects: ['puzzle-whale', 'puzzle-boat', 'puzzle-submarine'] },
  { kind: 'tracks', subjects: ['puzzle-train'] },
  { kind: 'road', subjects: ['car-firetruck', 'car-police', 'car-dumptruck'] },
  { kind: 'forest', subjects: ['hide-owl', 'hide-fox', 'hide-bunny'] },
  { kind: 'pond', subjects: ['hide-frog', 'hide-duck'] }
];

const TOTAL_ROUNDS = 5;

const shadowCache = new Map<SpriteKey, HTMLCanvasElement>();

function getSilhouetteCanvas(key: SpriteKey): HTMLCanvasElement | null {
  const cached = shadowCache.get(key);
  if (cached) return cached;
  const sprite = getSprite(key);
  if (!sprite) return null;

  const off = document.createElement('canvas');
  off.width = sprite.naturalWidth;
  off.height = sprite.naturalHeight;
  const octx = off.getContext('2d');
  if (!octx) return null;
  octx.drawImage(sprite, 0, 0);
  octx.globalCompositeOperation = 'source-in';
  octx.fillStyle = '#253159';
  octx.fillRect(0, 0, off.width, off.height);
  shadowCache.set(key, off);
  return off;
}

function drawVectorFood(ctx: CanvasRenderingContext2D, kind: 'fish' | 'bone' | 'bug', x: number, y: number, scale = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (kind === 'fish') {
    ctx.fillStyle = '#4FC3F7';
    ctx.strokeStyle = '#0288D1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(38, -14);
    ctx.lineTo(38, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-4, 0, 28, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-18, -4, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'bone') {
    ctx.fillStyle = '#FFF8E7';
    ctx.strokeStyle = '#C9A87C';
    ctx.lineWidth = 3;
    for (const [kx, ky] of [[-24, -8], [-24, 8], [24, -8], [24, 8]]) {
      ctx.beginPath();
      ctx.arc(kx, ky, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillRect(-24, -8, 48, 16);
    ctx.beginPath();
    ctx.moveTo(-22, -8);
    ctx.lineTo(22, -8);
    ctx.moveTo(-22, 8);
    ctx.lineTo(22, 8);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(225, 245, 254, 0.9)';
    ctx.strokeStyle = '#81D4FA';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(-12, -16, 12, 8, -0.5, 0, Math.PI * 2);
    ctx.ellipse(12, -16, 12, 8, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7E57C2';
    ctx.beginPath();
    ctx.ellipse(0, 4, 18, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFD54F';
    ctx.beginPath();
    ctx.arc(-6, -2, 3, 0, Math.PI * 2);
    ctx.arc(6, -2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHabitatArt(ctx: CanvasRenderingContext2D, kind: HabitatKind, x: number, y: number, w: number, h: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 20);
  ctx.clip();

  const habSprites: Record<HabitatKind, SpriteKey> = {
    sky: 'hab-sky',
    ocean: 'hab-ocean',
    tracks: 'hab-tracks',
    road: 'hab-road',
    forest: 'hab-forest',
    pond: 'hab-pond'
  };
  const habSprite = getSprite(habSprites[kind]);
  if (habSprite) {
    const scale = Math.max(w / habSprite.naturalWidth, h / habSprite.naturalHeight);
    const dw = habSprite.naturalWidth * scale;
    const dh = habSprite.naturalHeight * scale;
    ctx.drawImage(habSprite, -dw * 0.5, -dh * 0.5, dw, dh);
    ctx.restore();
    return;
  }

  if (kind === 'sky') {
    ctx.fillStyle = '#81D4FA';
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
    ctx.fillStyle = '#FFD54F';
    ctx.beginPath();
    ctx.arc(-w * 0.3, -h * 0.25, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    for (const cx of [-20, 42]) {
      ctx.beginPath();
      ctx.arc(cx - 16, 12, 16, 0, Math.PI * 2);
      ctx.arc(cx, 2, 22, 0, Math.PI * 2);
      ctx.arc(cx + 18, 12, 15, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'ocean') {
    ctx.fillStyle = '#B2EBF2';
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
    ctx.fillStyle = '#00ACC1';
    ctx.fillRect(-w * 0.5, -8, w, h * 0.6);
    ctx.fillStyle = '#4DD0E1';
    for (let wx = -w * 0.45; wx < w * 0.5; wx += 42) {
      ctx.beginPath();
      ctx.arc(wx, -8, 22, Math.PI, 0);
      ctx.fill();
    }
  } else if (kind === 'tracks') {
    ctx.fillStyle = '#DCEDC8';
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
    ctx.fillStyle = '#8D6E63';
    for (let tx = -w * 0.44; tx < w * 0.46; tx += 30) {
      ctx.fillRect(tx, -12, 14, 52);
    }
    ctx.fillStyle = '#78909C';
    ctx.fillRect(-w * 0.5, -4, w, 8);
    ctx.fillRect(-w * 0.5, 24, w, 8);
  } else if (kind === 'road') {
    ctx.fillStyle = '#C8E6C9';
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
    ctx.fillStyle = '#546E7A';
    ctx.fillRect(-w * 0.5, -16, w, 74);
    ctx.fillStyle = '#FFF59D';
    for (let dx = -w * 0.4; dx < w * 0.45; dx += 40) {
      ctx.fillRect(dx, 17, 24, 6);
    }
  } else if (kind === 'forest') {
    ctx.fillStyle = '#E8F5E9';
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
    ctx.fillStyle = '#81C784';
    ctx.fillRect(-w * 0.5, 26, w, h * 0.4);
    for (const px of [-54, 0, 54]) {
      ctx.fillStyle = '#6D4C41';
      ctx.fillRect(px - 6, 6, 12, 26);
      ctx.fillStyle = '#388E3C';
      ctx.beginPath();
      ctx.moveTo(px, -48);
      ctx.lineTo(px + 28, 12);
      ctx.lineTo(px - 28, 12);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#E1F5FE';
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
    ctx.fillStyle = '#29B6F6';
    ctx.beginPath();
    ctx.ellipse(0, 20, w * 0.44, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#66BB6A';
    ctx.beginPath();
    ctx.arc(0, 18, 34, 0.25, Math.PI * 1.9);
    ctx.lineTo(0, 18);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawAssociationsIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 58;
  ctx.scale(s, s);
  drawSpriteContained(ctx, 'hide-bunny', -22, -6, 66, 66);
  drawSpriteContained(ctx, 'ing-carrot', 24, 10, 56, 56);
  ctx.restore();
}

export class AssociationsScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onBack: () => void;
  private readonly homeButton: HomeHoldButton;

  private mode: AssocMode = 'food';
  private phase: ScenePhase = 'mode_pick';
  private time = 0;
  private phaseTimer = 0;
  private roundIndex = 0;
  private modePress: Record<AssocMode, number> = { food: 0, shadows: 0, habitats: 0 };

  private slots: TargetSlot[] = [];
  private items: MatchItem[] = [];
  private draggingId: string | null = null;
  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private dragStartPos: { x: number; y: number } | null = null;
  private dragMoved = false;
  private selectedId: string | null = null;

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
    this.homeButton = new HomeHoldButton(() => {
      this.homeButton.reset();
      if (this.phase === 'mode_pick') this.onBack();
      else this.enterModePick();
    });
  }

  public enter(): void {
    this.time = 0;
    this.enterModePick();
  }

  private enterModePick(): void {
    this.phase = 'mode_pick';
    this.homeButton.reset();
    this.particles.clear();
    this.hint.setEnabled(true);
    this.hint.setConfig({ mode: 'tap', x1: MODE_CARDS[0].x, y1: MODE_CARDS[0].y });
  }

  public exit(): void {
    this.hint.setEnabled(false);
    this.hint.setConfig(null);
  }

  private startMode(selected: AssocMode): void {
    this.mode = selected;
    this.roundIndex = 0;
    this.particles.clear();
    this.setupRound();
  }

  private setupRound(): void {
    this.phase = 'playing';
    this.phaseTimer = 0;
    this.draggingId = null;
    this.selectedId = null;

    const topXs = [290, 640, 990];
    const botXs = [320, 640, 960];

    if (this.mode === 'food') {
      const picks = shuffleCopy(FOOD_PAIRS).slice(0, 3);
      this.slots = picks.map((p, idx) => ({
        pairId: p.id,
        x: topXs[idx],
        y: 235,
        w: 245,
        h: 205,
        matched: false,
        bounce: 0,
        shake: 0,
        animalSprite: p.animal
      }));
      const shuffled = shuffleCopy(picks);
      this.items = shuffled.map((p, idx) => ({
        pairId: p.id,
        x: botXs[idx],
        y: 525,
        homeX: botXs[idx],
        homeY: 525,
        r: 68,
        matched: false,
        sprite: p.food.sprite,
        vector: p.food.vector,
        bounce: 0
      }));
    } else if (this.mode === 'shadows') {
      const picks = shuffleCopy(SHADOW_POOL).slice(0, 3);
      this.slots = picks.map((sp, idx) => ({
        pairId: sp,
        x: topXs[idx],
        y: 235,
        w: 245,
        h: 205,
        matched: false,
        bounce: 0,
        shake: 0,
        shadowSprite: sp
      }));
      const shuffled = shuffleCopy(picks);
      this.items = shuffled.map((sp, idx) => ({
        pairId: sp,
        x: botXs[idx],
        y: 525,
        homeX: botXs[idx],
        homeY: 525,
        r: 68,
        matched: false,
        sprite: sp,
        bounce: 0
      }));
    } else {
      const picks = shuffleCopy(HABITAT_DEFS).slice(0, 3);
      const chosenSubjects = picks.map((h) => ({
        kind: h.kind,
        sprite: h.subjects[Math.floor(Math.random() * h.subjects.length)]
      }));
      this.slots = chosenSubjects.map((c, idx) => ({
        pairId: c.kind,
        x: topXs[idx],
        y: 235,
        w: 245,
        h: 205,
        matched: false,
        bounce: 0,
        shake: 0,
        habitat: c.kind
      }));
      const shuffled = shuffleCopy(chosenSubjects);
      this.items = shuffled.map((c, idx) => ({
        pairId: c.kind,
        x: botXs[idx],
        y: 525,
        homeX: botXs[idx],
        homeY: 525,
        r: 68,
        matched: false,
        sprite: c.sprite,
        bounce: 0
      }));
    }

    if (this.roundIndex === 0) {
      const first = this.items[0];
      const match = this.slots.find((s) => s.pairId === first.pairId);
      if (match) {
        this.hint.setEnabled(true);
        this.hint.setConfig({ mode: 'drag', x1: first.homeX, y1: first.homeY, x2: match.x, y2: match.y });
      }
    }
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);

    for (const m of Object.keys(this.modePress) as AssocMode[]) {
      if (this.modePress[m] > 0) this.modePress[m] = Math.max(0, this.modePress[m] - dt * 5);
    }
    for (const s of this.slots) {
      if (s.bounce > 0) s.bounce = Math.max(0, s.bounce - dt * 3);
      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 3.5);
    }
    for (const it of this.items) {
      if (it.bounce > 0) it.bounce = Math.max(0, it.bounce - dt * 3);
    }

    if (this.phase === 'round_clear') {
      this.phaseTimer += dt;
      if (this.phaseTimer >= 1.1) {
        this.roundIndex++;
        if (this.roundIndex < TOTAL_ROUNDS) {
          this.setupRound();
        } else {
          this.phase = 'celebrate';
          this.hint.setConfig(null);
          audio.playFanfare();
          this.particles.confetti(VIRTUAL_WIDTH * 0.5, 250, 68);
        }
      }
    }
  }

  private tryMatch(item: MatchItem, slot: TargetSlot): boolean {
    if (slot.matched) return false;
    if (item.pairId === slot.pairId) {
      item.matched = true;
      slot.matched = true;
      slot.bounce = 1;
      slot.matchedVisual = item;
      this.selectedId = null;
      this.hint.setConfig(null);
      audio.playDing();
      if (item.sprite?.startsWith('car-') || item.sprite === 'puzzle-train') audio.playHonk();
      else audio.playChirp(1.1);
      this.particles.burst(slot.x, slot.y, 18, ['#FFD54F', '#66BB6A', '#FF80AB'], {
        shape: 'heart',
        minSize: 8,
        maxSize: 14
      });

      if (this.slots.every((s) => s.matched)) {
        this.phase = 'round_clear';
        this.phaseTimer = 0;
      }
      return true;
    }

    slot.shake = 1;
    item.x = item.homeX;
    item.y = item.homeY;
    audio.playBubble();
    return false;
  }

  public onPointerDown(p: PointerState): void {
    if (this.homeButton.onPointerDown(p)) return;
    this.hint.notifyActivity();

    if (this.phase === 'mode_pick') {
      for (const c of MODE_CARDS) {
        if (Math.abs(p.x - c.x) <= c.w * 0.5 && Math.abs(p.y - c.y) <= c.h * 0.5) {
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
        this.enterModePick();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    for (const item of this.items) {
      if (item.matched) continue;
      if (Math.hypot(p.x - item.x, p.y - item.y) <= item.r + 16) {
        this.draggingId = item.pairId;
        this.dragOffsetX = item.x - p.x;
        this.dragOffsetY = item.y - p.y;
        this.dragStartPos = { x: p.x, y: p.y };
        this.dragMoved = false;
        this.selectedId = item.pairId;
        item.bounce = 0.7;
        audio.playPop(1.1);
        return;
      }
    }

    if (this.selectedId !== null) {
      const sel = this.items.find((it) => it.pairId === this.selectedId && !it.matched);
      if (sel) {
        for (const slot of this.slots) {
          if (!slot.matched && Math.abs(p.x - slot.x) <= slot.w * 0.55 && Math.abs(p.y - slot.y) <= slot.h * 0.55) {
            this.tryMatch(sel, slot);
            return;
          }
        }
      }
    }
  }

  public onPointerMove(p: PointerState): void {
    this.homeButton.onPointerMove(p);
    if (this.phase !== 'playing' || this.draggingId === null || !p.isDown) return;

    const item = this.items.find((it) => it.pairId === this.draggingId && !it.matched);
    if (!item) return;
    item.x = p.x + this.dragOffsetX;
    item.y = p.y + this.dragOffsetY;
    if (this.dragStartPos && Math.hypot(p.x - this.dragStartPos.x, p.y - this.dragStartPos.y) > 20) {
      this.dragMoved = true;
    }
  }

  public onPointerUp(p: PointerState): void {
    this.homeButton.onPointerUp(p);
    if (this.phase !== 'playing' || this.draggingId === null) {
      this.draggingId = null;
      return;
    }

    const item = this.items.find((it) => it.pairId === this.draggingId && !it.matched);
    this.draggingId = null;
    if (!item) return;

    if (this.dragMoved) {
      let best: TargetSlot | null = null;
      let bestDist = 145;
      for (const slot of this.slots) {
        if (slot.matched) continue;
        const d = Math.hypot(item.x - slot.x, item.y - slot.y);
        if (d < bestDist) {
          bestDist = d;
          best = slot;
        }
      }
      if (best) {
        this.tryMatch(item, best);
      } else {
        item.x = item.homeX;
        item.y = item.homeY;
      }
    } else {
      item.x = item.homeX;
      item.y = item.homeY;
    }
  }

  private drawMatchVisual(ctx: CanvasRenderingContext2D, item: MatchItem, x: number, y: number, scale = 1): void {
    if (item.sprite && drawSpriteContained(ctx, item.sprite, x, y, 96 * scale, 96 * scale)) {
      return;
    }
    if (item.vector) {
      drawVectorFood(ctx, item.vector, x, y, 1.3 * scale);
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawPastelBackdrop(ctx, this.viewport, {
      skyTop: '#FFF3E0',
      skyBottom: '#FFFDF8',
      hillColor: '#DCEDC8',
      groundTop: '#C5E1A5',
      groundBottom: '#9CCC65'
    }, 430);

    if (this.phase === 'mode_pick') {
      for (let i = 0; i < MODE_CARDS.length; i++) {
        const c = MODE_CARDS[i];
        const bob = Math.sin(this.time * 2.2 + i * 1.1) * 4;
        drawModeCardBase(ctx, c.x, c.y, c.w, c.h, c.bg, c.border, c.stars, this.modePress[c.id], bob);
        ctx.save();
        ctx.translate(c.x, c.y + bob);
        if (c.id === 'food') {
          drawSpriteContained(ctx, 'hide-bunny', -46, -10, 105, 105);
          drawSpriteContained(ctx, 'ing-carrot', 50, 8, 86, 86);
        } else if (c.id === 'shadows') {
          const sil = getSilhouetteCanvas('car-firetruck');
          if (sil) ctx.drawImage(sil, -102, -56, 110, 86);
          drawSpriteContained(ctx, 'car-firetruck', 48, 0, 112, 86);
        } else {
          drawHabitatArt(ctx, 'ocean', 0, -10, 215, 128);
          drawSpriteContained(ctx, 'puzzle-whale', 0, 6, 102, 88);
        }
        ctx.restore();
      }
      this.homeButton.render(ctx);
      return;
    }

    drawRoundDots(ctx, this.phase === 'celebrate' ? TOTAL_ROUNDS : this.roundIndex, TOTAL_ROUNDS);

    if (this.phase === 'celebrate') {
      drawEndDishButtons(ctx, this.time, drawAssociationsIcon);
      this.homeButton.render(ctx);
      return;
    }

    // Top target cards
    for (const slot of this.slots) {
      const bounceScale = 1 + Math.sin(slot.bounce * Math.PI) * 0.1;
      const shakeAngle = slot.shake > 0 ? Math.sin(slot.shake * Math.PI * 5) * 0.08 : 0;

      ctx.save();
      ctx.translate(slot.x, slot.y);
      ctx.scale(bounceScale, bounceScale);
      ctx.rotate(shakeAngle);

      ctx.fillStyle = 'rgba(60, 70, 90, 0.16)';
      ctx.beginPath();
      ctx.roundRect(-slot.w * 0.5, -slot.h * 0.5 + 10, slot.w, slot.h, 28);
      ctx.fill();

      ctx.fillStyle = slot.matched ? '#F1F8E9' : '#FFFFFF';
      ctx.strokeStyle = slot.matched ? '#66BB6A' : '#B0BEC5';
      ctx.lineWidth = slot.matched ? 7 : 5;
      ctx.beginPath();
      ctx.roundRect(-slot.w * 0.5, -slot.h * 0.5, slot.w, slot.h, 28);
      ctx.fill();
      ctx.stroke();

      if (slot.animalSprite) {
        drawSpriteContained(ctx, slot.animalSprite, slot.matched ? -36 : 0, 0, 126, 126);
        if (slot.matched && slot.matchedVisual) {
          this.drawMatchVisual(ctx, slot.matchedVisual, 48, 20, 0.85);
        }
      } else if (slot.shadowSprite) {
        if (slot.matched) {
          drawSpriteContained(ctx, slot.shadowSprite, 0, 0, 150, 140);
        } else {
          const sil = getSilhouetteCanvas(slot.shadowSprite);
          if (sil) {
            const aspect = sil.width / Math.max(1, sil.height);
            let dw = 150;
            let dh = dw / aspect;
            if (dh > 140) {
              dh = 140;
              dw = dh * aspect;
            }
            ctx.drawImage(sil, -dw * 0.5, -dh * 0.5, dw, dh);
          }
        }
      } else if (slot.habitat) {
        drawHabitatArt(ctx, slot.habitat, 0, 0, slot.w - 22, slot.h - 22);
        if (slot.matched && slot.matchedVisual) {
          this.drawMatchVisual(ctx, slot.matchedVisual, 0, 6, 1.05);
        }
      }

      ctx.restore();
    }

    // Bottom pads & match items
    for (const item of this.items) {
      if (item.matched) continue;
      const isSelected = this.selectedId === item.pairId;
      const isDragged = this.draggingId === item.pairId;

      ctx.save();
      ctx.fillStyle = isSelected ? '#FFF9C4' : 'rgba(255, 255, 255, 0.94)';
      ctx.strokeStyle = isSelected ? '#FFB300' : '#D7CCC8';
      ctx.lineWidth = isSelected ? 5 : 3.5;
      ctx.beginPath();
      ctx.arc(item.homeX, item.homeY, item.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (!isDragged) {
        const s = 1 + Math.sin(item.bounce * Math.PI) * 0.14;
        this.drawMatchVisual(ctx, item, item.x, item.y, s);
      }
    }

    if (this.draggingId !== null) {
      const dragged = this.items.find((it) => it.pairId === this.draggingId && !it.matched);
      if (dragged) {
        this.drawMatchVisual(ctx, dragged, dragged.x, dragged.y, 1.16);
      }
    }

    this.homeButton.render(ctx);
  }
}
