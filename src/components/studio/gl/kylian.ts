// Live picture of kylian.football for the column: the game's own Deep Drive stadium, running.
// The golden-hour sky, the crowd and the crawling LED boards, and the default footballer doing
// keepy-uppies on the centre circle while he waits for an answer, exactly as in the game.
// The wordmark is the sheet's `mark` layer.
//
// kylian/scene.js is the game's SceneEngine bundled into one file, loaded only when this sheet
// comes near. To rebuild it, from the kylian-football repo root, with a two-line entry file
// next to engine.ts (`export { SceneEngine } from "./engine"; export { DEFAULT_SPEC } from "@kylian/sprites";`):
//   npx esbuild apps/web/app/dive/_scene/<entry>.ts --bundle --format=esm --minify --target=es2022 \
//     --tsconfig=apps/web/tsconfig.json --outfile=<portfolio>/src/components/studio/gl/kylian/scene.js
// Built from kylian-football 9a02fb0. The pixel font is Jersey 10 (SIL OFL 1.1, public/work/kylian/OFL.txt).
//
// The engine draws into its own canvas on its own frame loop, laid out for a 600 x 750 box: the
// same framing as the still. Each picture is copied into this source's fixed-size canvas with
// whole-pixel scaling, so the pixel art stays hard-edged. Until the engine is ready, that canvas
// shows a plain capture of the same scene, so the sheet never flashes empty.

import { HANDHELD_FRAME, handheld } from "./handheld";
import type { SceneEngine } from "./kylian/scene.js";

const BOX_W = 600; // css px the scene is laid out for (the sheet is 4:5)
const BOX_H = 750;
const PLAIN = "/work/kylian-plain.webp"; // the scene alone, without the wordmark
const FONT_URL = "/work/kylian/Jersey10-Regular.ttf";
const FAMILY = "KF Jersey 10";
const MIN_FRAME = 1 / 60;
const IDLE_MS = 400; // no picture asked for this long: the sheet is away, so the engine rests

let fontLoad: Promise<string> | null = null;
function loadFont(): Promise<string> {
  fontLoad ??= (async () => {
    try {
      const face = new FontFace(FAMILY, `url(${FONT_URL})`);
      await face.load();
      document.fonts.add(face);
      return `"${FAMILY}"`; // quoted: the engine writes `${px}px ${family}`, and a bare "10" breaks that shorthand
    } catch {
      return "monospace";
    }
  })();
  return fontLoad;
}

export class KylianSource {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private scene: HTMLCanvasElement | null = null;
  private engine: SceneEngine | null = null;
  private disposed = false;
  private last = -1;
  private seen = 0;
  private awake = false;
  private watch = 0;
  private fresh = true; // something new to copy (the plain picture, or the engine's first frame)
  private minFrame = handheld() ? HANDHELD_FRAME : MIN_FRAME;

  private constructor(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.boot();
  }

  // a phone gets the 1x picture (its sheet is ~300 css px wide), everything else 2x
  static create(): KylianSource | null {
    if (typeof document === "undefined") return null;
    const k = handheld() ? 1 : 2;
    const canvas = document.createElement("canvas");
    canvas.width = BOX_W * k;
    canvas.height = BOX_H * k;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#1a1d3d"; // the game's zenith sky, for the moment before anything loads
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return new KylianSource(canvas, ctx);
  }

  private async boot() {
    const plain = new Image();
    plain.decoding = "async";
    plain.src = PLAIN;
    plain
      .decode()
      .then(() => {
        if (this.disposed || this.engine) return;
        this.ctx.drawImage(plain, 0, 0, this.canvas.width, this.canvas.height);
        this.fresh = true;
      })
      .catch(() => {});

    try {
      const [mod, family] = await Promise.all([import("./kylian/scene.js"), loadFont()]);
      if (this.disposed) return;
      const scene = document.createElement("canvas");
      const engine = new mod.SceneEngine(scene, { onState() {}, onMoveEnd() {} });
      engine.setSize(BOX_W, BOX_H);
      engine.setFont(family);
      engine.setInputs({ spec: mod.DEFAULT_SPEC, ballId: "matchday", points: 0, move: null, varCheck: false });
      this.scene = scene;
      this.engine = engine;
      this.wake();
      this.watch = window.setInterval(this.rest, 250);
    } catch {
      // the plain picture stays
    }
  }

  // the column only asks for pictures while the sheet is near: when it stops asking, pause the
  // engine's own loop (it picks the juggle up again when the sheet comes back)
  private rest = () => {
    if (this.awake && performance.now() - this.seen > IDLE_MS) {
      this.awake = false;
      this.engine?.setVisibility(false, false);
    }
  };

  private wake() {
    this.seen = performance.now();
    if (this.awake || !this.engine) return;
    this.awake = true;
    this.engine.setVisibility(true, true);
  }

  changed(timeSec: number): boolean {
    this.wake();
    if (this.fresh) return true;
    if (!this.engine || timeSec - this.last < this.minFrame) return false;
    this.last = timeSec;
    return true;
  }

  render(): void {
    if (this.disposed) return;
    this.wake();
    this.fresh = false;
    const scene = this.scene;
    if (!scene || scene.width < 2) return;
    // the engine's backing store is 600 x 750 times a whole device ratio (1 or 2): scale it to
    // this canvas by a whole factor (or exactly half), never a fraction
    this.ctx.drawImage(scene, 0, 0, this.canvas.width, this.canvas.height);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    clearInterval(this.watch);
    this.engine?.destroy();
    this.engine = null;
    if (this.scene) this.scene.width = this.scene.height = 1;
    this.scene = null;
    this.canvas.width = this.canvas.height = 1;
  }
}
