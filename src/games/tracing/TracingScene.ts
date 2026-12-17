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
import { SpriteKey } from '../../engine/sprites';
import { VIRTUAL_WIDTH, Viewport } from '../../engine/viewport';
import {
  drawMiniStar,
  drawPastelBackdrop,
  drawSpriteContained
} from '../shared/gameUi';

type ScenePhase = 'gallery' | 'playing' | 'celebrate';

interface Pt {
  x: number;
  y: number;
}

interface TraceTrackSpec {
  id: string;
  bg: string;
  border: string;
  traveler: SpriteKey;
  goalSprite?: SpriteKey;
  points: Pt[];
}

const SCALE_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

function samplePath(count: number, fn: (t: number) => Pt): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < count; i++) {
    out.push(fn(i / (count - 1)));
  }
  return out;
}

const TRACK_SPECS: TraceTrackSpec[] = [
  {
    id: 'straight',
    bg: '#FFF4F3',
    border: '#EF5350',
    traveler: 'car-firetruck',
    goalSprite: 'puzzle-house',
    points: samplePath(70, (t) => ({ x: 220 + t * 840, y: 360 }))
  },
  {
    id: 'wave',
    bg: '#EFF8FF',
    border: '#29B6F6',
    traveler: 'puzzle-boat',
    points: samplePath(84, (t) => ({
      x: 210 + t * 860,
      y: 360 + Math.sin(t * Math.PI * 3) * 115
    }))
  },
  {
    id: 'zigzag',
    bg: '#FFF8EB',
    border: '#FFA726',
    traveler: 'puzzle-train',
    goalSprite: 'puzzle-castle',
    points: samplePath(84, (t) => {
      const seg = t * 4;
      const idx = Math.min(3, Math.floor(seg));
      const f = seg - idx;
      const ys = [465, 225, 465, 225, 465];
      return { x: 220 + t * 840, y: ys[idx] + (ys[idx + 1] - ys[idx]) * f };
    })
  },
  {
    id: 'circle',
    bg: '#F2FAED',
    border: '#66BB6A',
    traveler: 'hide-duck',
    points: samplePath(86, (t) => {
      const a = -Math.PI * 0.5 + t * Math.PI * 2;
      return { x: 640 + Math.cos(a) * 230, y: 360 + Math.sin(a) * 170 };
    })
  },
  {
    id: 'arch',
    bg: '#FDF2F8',
    border: '#EC4899',
    traveler: 'hide-bunny',
    goalSprite: 'ing-carrot',
    points: samplePath(76, (t) => ({
      x: 230 + t * 820,
      y: 485 - Math.sin(t * Math.PI) * 285
    }))
  },
  {
    id: 'heart',
    bg: '#FFF2F6',
    border: '#F06292',
    traveler: 'hide-cat',
    points: samplePath(92, (t) => {
      const a = Math.PI + t * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(a), 3);
      const hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
      return { x: 640 + hx * 13.5, y: 345 + hy * 11.5 };
    })
  },
  {
    id: 'star',
    bg: '#EFF3FF',
    border: '#5C6BC0',
    traveler: 'puzzle-rocket',
    points: samplePath(95, (t) => {
      const verts: Pt[] = [];
      for (let i = 0; i <= 10; i++) {
        const rad = i % 2 === 0 ? 195 : 85;
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        verts.push({ x: 640 + Math.cos(ang) * rad * 1.15, y: 365 + Math.sin(ang) * rad });
      }
      const seg = t * 10;
      const idx = Math.min(9, Math.floor(seg));
      const f = seg - idx;
      return {
        x: verts[idx].x + (verts[idx + 1].x - verts[idx].x) * f,
        y: verts[idx].y + (verts[idx + 1].y - verts[idx].y) * f
      };
    })
  },
  {
    id: 'spiral',
    bg: '#F3FAEE',
    border: '#43A047',
    traveler: 'hide-frog',
    points: samplePath(96, (t) => {
      const a = t * Math.PI * 4.2;
      const rad = 32 + t * 165;
      return { x: 640 + Math.cos(a) * rad * 1.25, y: 365 + Math.sin(a) * rad };
    })
  }
];

export function drawTracingIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 58;
  ctx.scale(s, s);

  ctx.strokeStyle = '#90CAF9';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.moveTo(-48, 22);
  ctx.bezierCurveTo(-18, -32, 18, 32, 48, -22);
  ctx.stroke();
  ctx.setLineDash([]);

  drawSpriteContained(ctx, 'hide-duck', -34, 16, 46, 46);
  drawMiniStar(ctx, 42, -20, 14);
  ctx.restore();
}

export class TracingScene implements Scene {
  private readonly viewport: Viewport;
  private readonly particles: ParticleSystem;
  private readonly hint: IdleHint;
  private readonly onBack: () => void;
  private readonly homeButton: HomeHoldButton;

  private phase: ScenePhase = 'gallery';
  private time = 0;
  private activeTrackIdx = 0;
  private progressIdx = 0;
  private isTracing = false;
  private pressMap: number[] = TRACK_SPECS.map(() => 0);
  private lastNoteMilestone = 0;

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
      if (this.phase === 'gallery') this.onBack();
      else this.enterGallery();
    });
  }

  public enter(): void {
    this.time = 0;
    this.enterGallery();
  }

  private enterGallery(): void {
    this.phase = 'gallery';
    this.homeButton.reset();
    this.particles.clear();
    this.hint.setEnabled(true);
    this.hint.setConfig({ mode: 'tap', x1: 235, y1: 230 });
  }

  public exit(): void {
    this.hint.setEnabled(false);
    this.hint.setConfig(null);
  }

  private startTrack(index: number): void {
    this.activeTrackIdx = index;
    this.phase = 'playing';
    this.progressIdx = 0;
    this.isTracing = false;
    this.lastNoteMilestone = 0;
    this.particles.clear();

    const pts = TRACK_SPECS[index].points;
    const target = pts[Math.min(12, pts.length - 1)];
    this.hint.setEnabled(true);
    this.hint.setConfig({ mode: 'drag', x1: pts[0].x, y1: pts[0].y, x2: target.x, y2: target.y });
  }

  private getGalleryCardRect(idx: number): { x: number; y: number; w: number; h: number } {
    const cols = [235, 505, 775, 1045];
    const rows = [230, 465];
    return { x: cols[idx % 4], y: rows[Math.floor(idx / 4)], w: 236, h: 196 };
  }

  public update(dt: number): void {
    this.time += dt;
    this.homeButton.update(dt);
    for (let i = 0; i < this.pressMap.length; i++) {
      if (this.pressMap[i] > 0) this.pressMap[i] = Math.max(0, this.pressMap[i] - dt * 5);
    }
  }

  private advanceTracingAlong(px: number, py: number): void {
    const spec = TRACK_SPECS[this.activeTrackIdx];
    const pts = spec.points;
    const maxLookahead = Math.min(pts.length - 1, this.progressIdx + 10);

    let bestIdx = this.progressIdx;
    let bestDist = 92;
    for (let i = this.progressIdx; i <= maxLookahead; i++) {
      const d = Math.hypot(px - pts[i].x, py - pts[i].y);
      if (d <= bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }

    if (bestIdx > this.progressIdx) {
      this.progressIdx = bestIdx;
      this.hint.setConfig(null);

      const pt = pts[this.progressIdx];
      if (this.progressIdx % 3 === 0) {
        this.particles.burst(pt.x, pt.y, 4, ['#FFD54F', '#FF80AB', '#4FC3F7'], {
          shape: 'star',
          minSpeed: 20,
          maxSpeed: 80,
          minSize: 5,
          maxSize: 9,
          life: 0.45,
          gravity: 40
        });
      }

      const milestone = Math.floor(this.progressIdx / 10);
      if (milestone > this.lastNoteMilestone) {
        this.lastNoteMilestone = milestone;
        audio.playXylophoneNote(SCALE_NOTES[milestone % SCALE_NOTES.length]);
      }

      if (this.progressIdx >= pts.length - 1) {
        this.phase = 'celebrate';
        this.isTracing = false;
        audio.playFanfare();
        this.particles.confetti(VIRTUAL_WIDTH * 0.5, 250, 74);
      }
    }
  }

  public onPointerDown(p: PointerState): void {
    if (this.homeButton.onPointerDown(p)) return;
    this.hint.notifyActivity();

    if (this.phase === 'gallery') {
      for (let i = 0; i < TRACK_SPECS.length; i++) {
        const r = this.getGalleryCardRect(i);
        if (Math.abs(p.x - r.x) <= r.w * 0.5 && Math.abs(p.y - r.y) <= r.h * 0.5) {
          this.pressMap[i] = 1;
          audio.playPop(1.2);
          this.startTrack(i);
          return;
        }
      }
      return;
    }

    if (this.phase === 'celebrate') {
      if (hitTestCircle(END_REPLAY_BTN, p.x, p.y)) {
        audio.playPop(1.2);
        this.startTrack(this.activeTrackIdx);
        return;
      }
      if (hitTestCircle(END_HOME_BTN, p.x, p.y)) {
        audio.playPop(1.0);
        this.enterGallery();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    const pts = TRACK_SPECS[this.activeTrackIdx].points;
    const cur = pts[this.progressIdx];
    const next = pts[Math.min(pts.length - 1, this.progressIdx + 4)];
    if (Math.hypot(p.x - cur.x, p.y - cur.y) <= 105 || Math.hypot(p.x - next.x, p.y - next.y) <= 105) {
      this.isTracing = true;
      audio.playPop(1.1);
      this.advanceTracingAlong(p.x, p.y);
    }
  }

  public onPointerMove(p: PointerState): void {
    this.homeButton.onPointerMove(p);
    if (this.phase !== 'playing' || !this.isTracing || !p.isDown) return;
    this.advanceTracingAlong(p.x, p.y);
  }

  public onPointerUp(p: PointerState): void {
    this.homeButton.onPointerUp(p);
    this.isTracing = false;
  }

  public render(ctx: CanvasRenderingContext2D): void {
    drawPastelBackdrop(ctx, this.viewport, {
      skyTop: '#E0F7FA',
      skyBottom: '#F8FDFF',
      hillColor: '#C5E1A5',
      groundTop: '#AED581',
      groundBottom: '#8BC34A'
    }, 480);

    if (this.phase === 'gallery') {
      for (let i = 0; i < TRACK_SPECS.length; i++) {
        const spec = TRACK_SPECS[i];
        const r = this.getGalleryCardRect(i);
        const bob = Math.sin(this.time * 2.2 + i * 0.8) * 3.5;
        const scale = 1 - this.pressMap[i] * 0.06;

        ctx.save();
        ctx.translate(r.x, r.y + bob);
        ctx.scale(scale, scale);

        ctx.fillStyle = 'rgba(40, 60, 80, 0.16)';
        ctx.beginPath();
        ctx.roundRect(-r.w * 0.5, -r.h * 0.5 + 8, r.w, r.h, 28);
        ctx.fill();

        ctx.fillStyle = spec.bg;
        ctx.strokeStyle = spec.border;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.roundRect(-r.w * 0.5, -r.h * 0.5, r.w, r.h, 28);
        ctx.fill();
        ctx.stroke();

        // Miniature dashed path preview
        ctx.strokeStyle = spec.border;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.setLineDash([6, 7]);
        ctx.beginPath();
        spec.points.forEach((pt, idx) => {
          const px = (pt.x - 640) * 0.18;
          const py = (pt.y - 360) * 0.25 - 10;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.setLineDash([]);

        drawSpriteContained(ctx, spec.traveler, -46, 42, 66, 56);
        if (spec.goalSprite) {
          drawSpriteContained(ctx, spec.goalSprite, 48, 42, 58, 52);
        } else {
          drawMiniStar(ctx, 48, 42, 18);
        }
        ctx.restore();
      }
      this.homeButton.render(ctx);
      return;
    }

    if (this.phase === 'celebrate') {
      drawEndDishButtons(ctx, this.time, drawTracingIcon);
      this.homeButton.render(ctx);
      return;
    }

    const spec = TRACK_SPECS[this.activeTrackIdx];
    const pts = spec.points;

    // Soft bright canvas board behind path
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.strokeStyle = spec.border;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(120, 110, 1040, 485, 36);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Uncompleted dotted path
    ctx.save();
    ctx.strokeStyle = '#CFD8DC';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([4, 34]);
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Completed colorful rainbow trail
    if (this.progressIdx > 0) {
      const grad = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[pts.length - 1].x, pts[pts.length - 1].y);
      grad.addColorStop(0, '#FF7043');
      grad.addColorStop(0.5, '#FFD54F');
      grad.addColorStop(1, '#66BB6A');

      ctx.save();
      ctx.strokeStyle = grad;
      ctx.lineWidth = 20;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i <= this.progressIdx; i++) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Goal emblem at finish
    const endPt = pts[pts.length - 1];
    if (spec.goalSprite) {
      drawSpriteContained(ctx, spec.goalSprite, endPt.x, endPt.y, 92, 86);
    } else {
      drawMiniStar(ctx, endPt.x, endPt.y, 32);
    }

    // Traveler character at current progress point with pulsing guide ring
    const curPt = pts[this.progressIdx];
    const pulseR = 46 + Math.sin(this.time * 5) * 6;
    ctx.save();
    ctx.strokeStyle = this.isTracing ? '#66BB6A' : 'rgba(255, 179, 0, 0.78)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(curPt.x, curPt.y, pulseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawSpriteContained(ctx, spec.traveler, curPt.x, curPt.y, 82, 74);

    this.homeButton.render(ctx);
  }
}
