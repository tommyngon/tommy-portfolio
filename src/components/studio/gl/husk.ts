// Offscreen "live picture" of the Huskelappen sheet, for another renderer to upload as a
// texture each frame. The app's mark, four translucent rounded diamonds, built as thin
// sheets of coloured glass: parallel, turned a little towards the light, standing in a row
// that recedes to the right. At rest they line up into the flat logo (tops level, each one a
// touch smaller than the one before). A mouse near one card lifts that card alone a little
// out of the row, towards the viewer, its shadow falling further and softer on the paper,
// and turns it a hair towards the pointer; the rest hold their places. Every move is a
// damped spring, so a hand-off from card to card never jumps in place or speed. The
// wordmark is the sheet's `mark` layer.
//
// The stage is the App Store's: the mark fills a white iOS app icon (a continuous-corner
// squircle with a soft studio shadow) standing on the app's warm paper, in front of a pale
// periwinkle disc, as on the app's own store screenshots. The stage is painted once; each
// frame only lays the glass over it.
import { HANDHELD_SCALE, handheld } from "./handheld";
import type { LiveSource } from "./seam";

// The sheet is 1200 x 1500 (VIEW units). The glass is drawn ZOOM times its first size: in
// its own units the sheet is SHEET_W wide, and every logo measure below is in those units.
const VIEW = 1200;
const ZOOM = 2.55;
const SHEET_W = VIEW / ZOOM;

// The stage, in VIEW units
const PAPER = "#e4e2d7"; // the app's warm paper, a step deeper than the portfolio's own so the sheet keeps its edge
const ICON_X = 600; // the icon's centre
const ICON_Y = 620;
const ICON = 560; // its side
const DISC_R = 455;

// The logo's silhouette at rest is centred in the icon.
const LOGO_X = SHEET_W / 2;
const LOGO_Y = (ICON_Y + 6) / ZOOM;

// Pinhole camera: a point (X, Y, Z) lands at (EYE_X + F X / Z, EYE_Y + F Y / Z), so depth
// Z = F is life size. The eye is level with the cards' top corners, which therefore stay on
// one line however far apart the cards are.
const F = 1400;
const EYE_X = LOGO_X;

// One card: a square with rounded corners turned 45 degrees into a diamond, its face turned
// TILT radians towards the upper left about an axis rising AXIS radians to the right. That
// is the logo's lean: a touch wider than tall, the top corner right of centre.
const HALF = 58; // centre to a (sharp) corner, in the card's plane
const ROUND = 5.5; // corner radius
const TILT = 0.56;
const AXIS = -0.49;
const THICK = 5; // seen as a thin edge along the lower right sides

// The row: card i (0 = blue, at the front) is centred on MID + (i - 1.5) * STEP.
const STEP_X = 24.5;
const STEP_Z = 52;
const MID_Z = F;

// The paper behind the row takes a soft shadow from each card, falling down and to the
// right; the further a card stands from the paper, the further and softer its shadow.
const PAPER_Z = F + 260;
const SHADOW_DX = 0.016; // shadow offset per unit of distance to the paper
const SHADOW_DY = 0.05;
const SHADOW_BLUR = 9; // sheet units
const SHADOW_INK = "rgba(52, 66, 140, 1)";

// Where two sheets overlap the logo is denser than one sheet simply laid over another:
// half of each sheet's colour is laid over, half added (order-free, like light).
const MIX = 0.5;

// A lifted card (sheet units): towards the viewer by under half a step, so the row keeps
// its order, and up off the line of the tops. Its shadow is cast as if it stood this much
// further from the paper. Its neighbours stir in sympathy, barely.
const LIFT_Z = 22;
const LIFT_Y = 10;
const LIFT_SHADOW = 150;
const NEIGHBOUR = 0.08;
const LEAN = 3.5; // the most the lifted card drifts towards the pointer
const TURN = 0.028; // and turns towards it, radians
const REACH = 1.3; // the pointer wakes a card within this many card-halves of its centre
const KEEP = 0.88; // the card already lifted wins a near tie, so no flicker between two

// One spring for all of it: slightly under critical (zeta 0.8), settling in about 0.55 s.
const OMEGA = 9.5;
const ZETA = 0.8;
const SUB = 1 / 240; // integration step, s

const MIN_FRAME = 1 / 90; // on high refresh screens, re-upload about every other frame

type Pt = readonly [number, number];
type Stop = readonly [number, string];
type Look = {
  from: Pt; // gradient across the face, in the card's own plane (x right, y down)
  to: Pt;
  stops: readonly Stop[];
  edge: string; // the sheet seen edge-on: the same glass, denser
  shadow: number; // opacity of its shadow
};

// Colours and opacities sampled from the app's mark (public/logo-mark.png), left to right.
// Each sheet but the first fades in from its left corner, which lies over its neighbour.
const LOOKS: readonly Look[] = [
  {
    from: [-HALF, 0],
    to: [HALF * 0.35, HALF * 0.8],
    stops: [
      [0, "rgba(40, 120, 245, 0.25)"],
      [0.4, "rgba(8, 0, 236, 0.32)"],
      [1, "rgba(96, 0, 229, 0.3)"],
    ],
    edge: "rgba(40, 20, 210, 0.42)",
    shadow: 0.2,
  },
  {
    from: [-HALF, 0],
    to: [HALF, 0],
    stops: [
      [0, "rgba(225, 0, 214, 0.08)"],
      [0.4, "rgba(232, 0, 212, 0.4)"],
      [1, "rgba(228, 0, 213, 0.42)"],
    ],
    edge: "rgba(170, 0, 170, 0.4)",
    shadow: 0.18,
  },
  {
    from: [-HALF, 0],
    to: [HALF, 0],
    stops: [
      [0, "rgba(250, 30, 0, 0.08)"],
      [0.5, "rgba(252, 38, 0, 0.36)"],
      [1, "rgba(248, 24, 0, 0.38)"],
    ],
    edge: "rgba(210, 30, 0, 0.38)",
    shadow: 0.16,
  },
  {
    from: [-HALF, 0],
    to: [HALF, 0],
    stops: [
      [0, "rgba(252, 150, 8, 0)"],
      [0.3, "rgba(252, 160, 8, 0.2)"],
      [0.55, "rgba(252, 172, 8, 0.49)"],
      [1, "rgba(253, 190, 20, 0.66)"],
    ],
    edge: "rgba(235, 150, 0, 0.48)",
    shadow: 0.13,
  },
];

// The card's plane on screen (weak perspective: each card is this map, scaled by F / Z),
// and the normal that points from its face into the screen.
const ax = Math.cos(AXIS), ay = Math.sin(AXIS), cT = Math.cos(TILT), sT = Math.sin(TILT);
const A11 = cT + (1 - cT) * ax * ax, A12 = (1 - cT) * ax * ay, A21 = A12, A22 = cT + (1 - cT) * ay * ay;
const NX = -ay * sT, NY = ax * sT, NZ = cT;
const project = ([x, y]: Pt): Pt => [A11 * x + A12 * y, A21 * x + A22 * y];

// The outline as a polygon (clockwise on screen), fine enough to build the edge from.
function outline(half: number, round: number, steps = 10): Pt[] {
  const pts: Pt[] = [];
  const reach = half - round * Math.SQRT2;
  for (const corner of [-0.5, 0, 0.5, 1]) {
    const phi = corner * Math.PI;
    for (let j = 0; j <= steps; j++) {
      const th = phi - Math.PI / 4 + (j / steps) * (Math.PI / 2);
      pts.push([reach * Math.cos(phi) + round * Math.cos(th), reach * Math.sin(phi) + round * Math.sin(th)]);
    }
  }
  return pts;
}

const OUTLINE = outline(HALF, ROUND);
const SCREEN = OUTLINE.map(project);
const TOP = -Math.min(...SCREEN.map((p) => p[1])); // centre to top corner, on screen
const BOTTOM = Math.max(...SCREEN.map((p) => p[1]));
const LEFT = -Math.min(...SCREEN.map((p) => p[0]));
const RIGHT = Math.max(...SCREEN.map((p) => p[0]));

// Rest layout: the cards' centres hang TOP below the eye, so every top corner is at eye level.
const depth = (i: number) => MID_Z + (i - 1.5) * STEP_Z;
const S0 = F / depth(0), S3 = F / depth(3);
const MID_X = -(S3 * (RIGHT + 1.5 * STEP_X) - S0 * (LEFT + 1.5 * STEP_X)) / (S0 + S3);
const EYE_Y = LOGO_Y - (S0 * (TOP + BOTTOM)) / 2;

// Back face offset on screen, taken back into the card's plane: the visible edge is the
// part of the back face that the front face does not cover.
const EDGE: Pt = (() => {
  const ox = THICK * NX, oy = THICK * (NY - (TOP / F) * NZ);
  const det = A11 * A22 - A12 * A21;
  return [(A22 * ox - A12 * oy) / det, (-A21 * ox + A11 * oy) / det];
})();

// Where the cards can be, at rest and lifted (with room for an overshoot, the lean and the
// turn), with room for their edges (sheet units).
const GLASS = (() => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const l of [0, 1.15])
    for (let i = 0; i < 4; i++) {
      const s = F / (depth(i) - LIFT_Z * l);
      const x = EYE_X + s * (MID_X + (i - 1.5) * STEP_X), y = EYE_Y + s * TOP - LIFT_Y * l;
      x0 = Math.min(x0, x - s * LEFT - LEAN);
      x1 = Math.max(x1, x + s * RIGHT + LEAN);
      y0 = Math.min(y0, y - s * TOP - LEAN);
      y1 = Math.max(y1, y + s * BOTTOM + LEAN);
    }
  return { x: x0 - 12, y: y0 - 12, w: x1 - x0 + 24, h: y1 - y0 + 24 };
})();

function edgePath(): Path2D {
  const n = OUTLINE.length;
  const facing = (i: number) => {
    const [px, py] = OUTLINE[i], [qx, qy] = OUTLINE[(i + 1) % n];
    const nx = qy - py, ny = px - qx; // outward for a clockwise outline (y down)
    return nx * EDGE[0] + ny * EDGE[1] > 0;
  };
  let start = 0;
  while (!(facing(start) && !facing((start + n - 1) % n))) start = (start + 1) % n;
  const chain: Pt[] = [];
  for (let i = start; ; i = (i + 1) % n) {
    chain.push(OUTLINE[i]);
    if (!facing(i)) break;
  }
  const path = new Path2D();
  chain.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  for (let i = chain.length - 1; i >= 0; i--) path.lineTo(chain[i][0] + EDGE[0], chain[i][1] + EDGE[1]);
  path.closePath();
  return path;
}

function facePath(half: number, round: number): Path2D {
  const path = new Path2D();
  const reach = half - round * Math.SQRT2;
  for (const corner of [-0.5, 0, 0.5, 1]) {
    const phi = corner * Math.PI;
    path.arc(reach * Math.cos(phi), reach * Math.sin(phi), round, phi - Math.PI / 4, phi + Math.PI / 4);
  }
  path.closePath();
  return path;
}

// Everything but the card (with the even-odd rule), to keep its shadow off it.
function outsidePath(face: Path2D): Path2D {
  const path = new Path2D();
  path.rect(-50 * HALF, -50 * HALF, 100 * HALF, 100 * HALF);
  path.addPath(face);
  return path;
}

// The upper left side, which faces the light: a fine highlight just inside the edge.
function rimPath(): Path2D {
  const w = 0.7;
  const half = HALF - w * Math.SQRT2, round = ROUND - w;
  const reach = half - round * Math.SQRT2;
  const path = new Path2D();
  path.arc(-reach, 0, round, Math.PI, Math.PI * 1.25);
  path.arc(0, -reach, round, -Math.PI * 0.75, -Math.PI * 0.5);
  return path;
}

// The cards' places at rest, and the inverse of the card's plane map, for finding the card
// under the pointer. The hit test uses the rest places, so a lifted card never runs away
// from the pointer that lifted it.
const REST = [0, 1, 2, 3].map((i) => {
  const s = F / depth(i);
  return { s, x: EYE_X + s * (MID_X + (i - 1.5) * STEP_X), y: EYE_Y + s * TOP };
});
const DET = A11 * A22 - A12 * A21;
const B11 = A22 / DET, B12 = -A12 / DET, B21 = -A21 / DET, B22 = A11 / DET;

// A damped spring per animated value, its target set from outside.
type Spring = { p: number; v: number; to: number };
const spring = (): Spring => ({ p: 0, v: 0, to: 0 });

export class HuskSource implements LiveSource {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private disposed = false;
  private first = true;
  private last = -1;

  private face = facePath(HALF, ROUND);
  private outside = outsidePath(this.face);
  private edge = edgePath();
  private rim = rimPath();
  private glass: CanvasRenderingContext2D | null;
  private fills: CanvasGradient[];
  private sheen: CanvasGradient;
  private shadow: HTMLCanvasElement | null;
  private s = [0, 0, 0, 0]; // per card this frame: scale, centre on the sheet, turn
  private x = [0, 0, 0, 0];
  private y = [0, 0, 0, 0];
  private r = [0, 0, 0, 0];

  // per card: how far lifted (0..1), its drift towards the pointer (sheet units), its turn
  private lift = [spring(), spring(), spring(), spring()];
  private dx = [spring(), spring(), spring(), spring()];
  private dy = [spring(), spring(), spring(), spring()];
  private turn = [spring(), spring(), spring(), spring()];
  private springs = [...this.lift, ...this.dx, ...this.dy, ...this.turn];
  private active = -1; // the card the pointer is at, or -1
  private stepped = -1; // time the springs were last advanced to
  private still = matchMedia("(prefers-reduced-motion: reduce)");

  private constructor(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
    this.canvas = canvas;
    this.ctx = ctx;
    // the coloured glass is mixed on its own layer, then laid on the paper in one go
    const k = canvas.width / SHEET_W;
    const layer = document.createElement("canvas");
    layer.width = Math.ceil(GLASS.w * k) + 2;
    layer.height = Math.ceil(GLASS.h * k) + 2;
    this.glass = layer.getContext("2d");
    const gctx = this.glass ?? ctx;
    this.fills = LOOKS.map((look) => {
      const g = gctx.createLinearGradient(look.from[0], look.from[1], look.to[0], look.to[1]);
      for (const [at, color] of look.stops) g.addColorStop(at, color);
      return g;
    });
    // light from the upper left: a soft sheen there, a breath of shade at the far side
    const sheen = ctx.createLinearGradient(-HALF / 2, -HALF / 2, HALF / 2, HALF / 2);
    sheen.addColorStop(0, "rgba(255, 255, 255, 0.14)");
    sheen.addColorStop(0.3, "rgba(255, 255, 255, 0)");
    sheen.addColorStop(1, "rgba(40, 20, 90, 0.04)");
    this.sheen = sheen;
    this.shadow = this.makeShadow();
    this.stage = paintStage(canvas.width, canvas.height);
  }

  private stage: HTMLCanvasElement | null;

  static create(width = 800, height = 1000): HuskSource | null {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    // on a phone the sheet is ~300 css px wide: a smaller picture, same drawing (it scales with the canvas)
    const k = handheld() ? HANDHELD_SCALE : 1;
    canvas.width = Math.max(1, Math.round(width * k));
    canvas.height = Math.max(1, Math.round(height * k));
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return null;
    return new HuskSource(canvas, ctx);
  }

  // One soft diamond, blurred once here; each frame only places it.
  private makeShadow(): HTMLCanvasElement | null {
    const k = this.canvas.width / SHEET_W;
    const pad = SHADOW_BLUR * 3;
    const w = Math.ceil((LEFT + RIGHT + 2 * pad) * k), h = Math.ceil((TOP + BOTTOM + 2 * pad) * k);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    if (!g) return null;
    // draw the shape off the canvas and let only its blurred shadow land on it
    g.shadowColor = SHADOW_INK;
    g.shadowBlur = SHADOW_BLUR * k * 2;
    g.shadowOffsetX = w * 2;
    g.setTransform(k * A11, k * A21, k * A12, k * A22, (LEFT + pad) * k - w * 2, (TOP + pad) * k);
    g.fillStyle = "#000";
    g.fill(this.face);
    return c;
  }

  // at: where the mouse is on the picture (0..1 across), or null once it has left.
  pointer(at: readonly [number, number] | null): void {
    let best = -1, bestD = REACH, lx = 0, ly = 0;
    if (at && !this.still.matches) {
      const px = at[0] * SHEET_W, py = (at[1] * this.canvas.height * SHEET_W) / this.canvas.width;
      // the pointer in each card's own plane: its distance from the centre, in card-halves
      // (|x| + |y| is 1 on the diamond's outline), the card already lifted favoured a little
      for (let i = 0; i < 4; i++) {
        const { s, x, y } = REST[i];
        const ox = (px - x) / s, oy = (py - y) / s;
        const u = B11 * ox + B12 * oy, v = B21 * ox + B22 * oy;
        const d = ((Math.abs(u) + Math.abs(v)) / HALF) * (i === this.active ? KEEP : 1);
        if (d < bestD) {
          bestD = d;
          best = i;
          lx = ox;
          ly = oy;
        }
      }
    }
    this.active = best;
    for (let i = 0; i < 4; i++) {
      const on = i === best;
      this.lift[i].to = on ? 1 : best >= 0 && Math.abs(i - best) === 1 ? NEIGHBOUR : 0;
      // towards the pointer, eased off at the edge of the card so it stays a lean, not a chase
      const pull = (q: number) => LEAN * Math.tanh(q / (HALF * 0.9));
      this.dx[i].to = on ? pull(lx) : 0;
      this.dy[i].to = on ? pull(ly) : 0;
      this.turn[i].to = on ? TURN * Math.tanh(lx / HALF) : 0;
    }
  }

  // Advance every spring to time t (semi-implicit Euler in small steps); true while any moves.
  private step(t: number): boolean {
    const dt = this.stepped < 0 ? 0 : Math.min(0.1, Math.max(0, t - this.stepped));
    this.stepped = t;
    const k = OMEGA * OMEGA, c = 2 * ZETA * OMEGA;
    let moving = false;
    for (const sp of this.springs) {
      if (sp.p === sp.to && sp.v === 0) continue;
      for (let left = dt; left > 1e-9; left -= SUB) {
        const h = Math.min(SUB, left);
        sp.v += (k * (sp.to - sp.p) - c * sp.v) * h;
        sp.p += sp.v * h;
      }
      // settled: land exactly on the target (at rest, exactly the still)
      if (Math.abs(sp.p - sp.to) < 1e-4 && Math.abs(sp.v) < 1e-3) {
        sp.p = sp.to;
        sp.v = 0;
      } else moving = true;
    }
    return moving;
  }

  changed(timeSec: number): boolean {
    if (this.first) {
      this.first = false;
      this.step(timeSec);
      return true;
    }
    if (timeSec - this.last < MIN_FRAME) return false;
    const moving = this.step(timeSec);
    return moving || this.springs.some((sp, j) => sp.p !== this.drawn[j]);
  }

  private drawn: number[] = new Array(16).fill(NaN);

  render(timeSec: number): void {
    if (this.disposed) return;
    if (timeSec !== this.stepped) this.step(timeSec);
    this.springs.forEach((sp, j) => (this.drawn[j] = sp.p));
    this.last = timeSec;

    const { ctx, canvas } = this;
    const k = canvas.width / SHEET_W;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    if (this.stage) ctx.drawImage(this.stage, 0, 0);
    else {
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    const { s, x, y, r } = this;
    const z = [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) {
      const l = this.lift[i].p;
      z[i] = depth(i) - LIFT_Z * l;
      s[i] = F / z[i];
      x[i] = EYE_X + s[i] * (MID_X + (i - 1.5) * STEP_X) + this.dx[i].p;
      y[i] = EYE_Y + s[i] * TOP - LIFT_Y * l + this.dy[i].p;
      r[i] = this.turn[i].p;
    }

    // the card's plane map, turned by r in the picture
    const set = (g: CanvasRenderingContext2D, i: number, ox: number, oy: number) => {
      const m = k * s[i], c = Math.cos(r[i]), sn = Math.sin(r[i]);
      g.setTransform(m * (c * A11 - sn * A21), m * (sn * A11 + c * A21), m * (c * A12 - sn * A22), m * (sn * A12 + c * A22), k * x[i] - ox, k * y[i] - oy);
    };
    const place = (i: number) => set(ctx, i, 0, 0);

    // Shadows only where the paper shows between and around the cards: seen through the
    // glass they would only dull its colours.
    const shadow = this.shadow;
    if (shadow) {
      ctx.save();
      for (let i = 0; i < 4; i++) {
        place(i);
        ctx.clip(this.outside, "evenodd");
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (let i = 0; i < 4; i++) {
        // lifted, the card stands further from the paper: its shadow falls further, wider, fainter
        const d = PAPER_Z - z[i] + LIFT_SHADOW * this.lift[i].p;
        const grow = s[i] * (0.96 + d / 2600);
        const w = shadow.width * grow, h = shadow.height * grow;
        const cx = (x[i] + d * SHADOW_DX) * k, cy = (y[i] + d * SHADOW_DY) * k;
        const ox = (LEFT + SHADOW_BLUR * 3) * k * grow, oy = (TOP + SHADOW_BLUR * 3) * k * grow;
        ctx.globalAlpha = LOOKS[i].shadow * Math.max(0, 1.25 - d / 1200);
        if (r[i] === 0) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.drawImage(shadow, cx - ox, cy - oy, w, h);
        } else {
          const c = Math.cos(r[i]), sn = Math.sin(r[i]);
          ctx.setTransform(c, sn, -sn, c, cx, cy);
          ctx.drawImage(shadow, -ox, -oy, w, h);
        }
      }
      ctx.restore();
    }

    // The glass first, mixed in the logo's order so the overlaps take the logo's colours;
    // then the light on each sheet and its edge, from the back of the row to the front,
    // which is what tells which sheet stands before which.
    const glass = this.glass;
    if (!glass) {
      for (let i = 0; i < 4; i++) {
        place(i);
        ctx.fillStyle = this.fills[i];
        ctx.fill(this.face);
      }
    } else {
      const ox = Math.floor(GLASS.x * k), oy = Math.floor(GLASS.y * k);
      glass.setTransform(1, 0, 0, 1, 0, 0);
      glass.clearRect(0, 0, glass.canvas.width, glass.canvas.height);
      for (let i = 0; i < 4; i++) {
        set(glass, i, ox, oy);
        glass.fillStyle = this.fills[i];
        glass.globalCompositeOperation = "source-over";
        glass.globalAlpha = 1 - MIX;
        glass.fill(this.face);
        glass.globalCompositeOperation = "lighter";
        glass.globalAlpha = MIX;
        glass.fill(this.face);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(glass.canvas, ox, oy);
    }
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = 1.2;
    for (let i = 3; i >= 0; i--) {
      place(i);
      ctx.fillStyle = this.sheen;
      ctx.fill(this.face);
      ctx.fillStyle = LOOKS[i].edge;
      ctx.fill(this.edge);
      ctx.stroke(this.rim);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.shadow) this.shadow.width = this.shadow.height = 1;
    if (this.glass) this.glass.canvas.width = this.glass.canvas.height = 1;
    if (this.stage) this.stage.width = this.stage.height = 1;
    this.shadow = null;
    this.glass = null;
    this.stage = null;
    this.canvas.width = this.canvas.height = 1;
  }
}

// A continuous-corner square (the iOS icon shape, a superellipse of degree 5) of side `size`
// centred on (cx, cy).
function squircle(g: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const a = size / 2, n = 5, steps = 160;
  g.beginPath();
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const c = Math.cos(t), sn = Math.sin(t);
    const x = cx + a * Math.sign(c) * Math.abs(c) ** (2 / n);
    const y = cy + a * Math.sign(sn) * Math.abs(sn) ** (2 / n);
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
}

// The paper, the disc and the empty icon, painted once at the canvas's size.
function paintStage(w: number, h: number): HTMLCanvasElement | null {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) return null;
  const k = w / VIEW;
  g.scale(k, k);

  // the paper, lit a touch from above
  g.fillStyle = PAPER;
  g.fillRect(0, 0, VIEW, (h / k));
  const light = g.createLinearGradient(0, 0, 0, h / k);
  light.addColorStop(0, "rgba(255, 255, 255, 0.18)");
  light.addColorStop(1, "rgba(255, 255, 255, 0)");
  g.fillStyle = light;
  g.fillRect(0, 0, VIEW, h / k);

  // the disc behind the icon, the app's periwinkle (#9ab9fc), as on its store screenshots: clear edged, softly shaded
  const disc = g.createRadialGradient(ICON_X, ICON_Y - DISC_R * 0.35, 0, ICON_X, ICON_Y, DISC_R);
  disc.addColorStop(0, "rgba(154, 185, 252, 0.22)");
  disc.addColorStop(1, "rgba(154, 185, 252, 0.42)");
  g.beginPath();
  g.arc(ICON_X, ICON_Y, DISC_R, 0, Math.PI * 2);
  g.fillStyle = disc;
  g.fill();

  // the icon: a wide soft shadow under it, a close one at its foot, then the white face
  g.save();
  squircle(g, ICON_X, ICON_Y, ICON);
  g.fillStyle = "#fff";
  g.shadowColor = "rgba(38, 44, 92, 0.16)";
  g.shadowBlur = 90 * k;
  g.shadowOffsetY = 46 * k;
  g.fill();
  g.shadowColor = "rgba(38, 44, 92, 0.12)";
  g.shadowBlur = 16 * k;
  g.shadowOffsetY = 6 * k;
  g.fill();
  g.restore();

  // the face: white, the faintest fall of light from the top, and a hairline rim
  squircle(g, ICON_X, ICON_Y, ICON);
  const face = g.createLinearGradient(0, ICON_Y - ICON / 2, 0, ICON_Y + ICON / 2);
  face.addColorStop(0, "#ffffff");
  face.addColorStop(1, "#f6f6f3");
  g.fillStyle = face;
  g.fill();
  g.lineWidth = 1.5;
  g.strokeStyle = "rgba(20, 20, 40, 0.06)";
  g.stroke();
  return c;
}
