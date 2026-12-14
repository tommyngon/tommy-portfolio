// Live picture of a spinning CD for the column: the project's own transparent render (the same
// files as on the project page), drawn every new video frame onto the site's paper at the
// still's exact framing, so the still and the live sheet line up. The video is never shown
// itself: it sits in a 1 px box off to the side and only feeds this canvas.
//
// If the browser refuses to play it on its own (Safari in Low Power Mode), the still stays, and
// the first tap, click or key on the page starts it.

import { handheld, HANDHELD_SCALE } from "./handheld";
import { cdFiles, playWhenAllowed } from "@/lib/cds";

// Sheet units (the still is 1200 x 1500): the 720 px square render, scaled to SQUARE and
// centred. public/work/bonvivant-sheet.webp is drawn with the same numbers.
export const CD_SHEET = { w: 1200, h: 1500, square: 960 } as const;
const PAPER = "#f1eee9"; // --c-paper
const IDLE_MS = 400; // no picture asked for this long: the sheet is away, so the video rests

type FrameVideo = HTMLVideoElement;

export class CDSource {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private video: FrameVideo;
  private disposed = false;
  private fresh = false;
  private playing = false;
  private seen = 0;
  private last = -1;
  private watch = 0;
  private scale: number;
  private stopWaiting: (() => void) | null = null;
  private frames: boolean; // the browser says when each new video frame is ready

  private constructor(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, video: FrameVideo, scale: number) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.video = video;
    this.scale = scale;
    video.addEventListener("playing", () => (this.playing = true));
    video.addEventListener("pause", () => (this.playing = false));
    this.frames = typeof video.requestVideoFrameCallback === "function";
    if (this.frames) {
      const tick = () => {
        if (this.disposed) return;
        this.fresh = true;
        video.requestVideoFrameCallback(tick);
      };
      video.requestVideoFrameCallback(tick);
    }
    this.watch = window.setInterval(this.rest, 250);
  }

  static create(name: string): CDSource | null {
    if (typeof document === "undefined") return null;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null; // the still
    const k = handheld() ? HANDHELD_SCALE : 1;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(CD_SHEET.w * k);
    canvas.height = Math.round(CD_SHEET.h * k);
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return null;
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const files = cdFiles(name);
    const video = document.createElement("video") as FrameVideo;
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "auto";
    video.setAttribute("playsinline", "");
    video.setAttribute("aria-hidden", "true");
    // in the page, so every browser decodes it, but out of sight and out of the way
    Object.assign(video.style, { position: "fixed", left: "-2px", top: "0", width: "1px", height: "1px", opacity: "0", pointerEvents: "none" });
    for (const [src, type] of [
      [files.hevc, 'video/mp4; codecs="hvc1"'],
      [files.webm, "video/webm"],
    ]) {
      const s = document.createElement("source");
      s.src = src;
      s.type = type;
      video.appendChild(s);
    }
    document.body.appendChild(video);
    // until the first frame arrives, the sheet shows the poster at the same framing
    const source = new CDSource(canvas, ctx, video, k);
    const poster = new Image();
    poster.decoding = "async";
    poster.src = files.poster;
    poster
      .decode()
      .then(() => {
        if (source.disposed || source.playing) return;
        source.draw(poster);
        source.fresh = true;
      })
      .catch(() => {});
    return source;
  }

  private draw(img: CanvasImageSource) {
    const { w, h, square } = CD_SHEET;
    const s = this.scale;
    this.ctx.fillStyle = PAPER;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.drawImage(img, ((w - square) / 2) * s, ((h - square) / 2) * s, square * s, square * s);
  }

  // the column only asks for pictures while the sheet is near: when it stops asking, pause
  private rest = () => {
    if (!this.video.paused && performance.now() - this.seen > IDLE_MS) this.video.pause();
  };

  private wake() {
    this.seen = performance.now();
    if (!this.video.paused || this.stopWaiting) return;
    this.stopWaiting = playWhenAllowed(this.video, () => (this.stopWaiting = null));
  }

  changed(timeSec: number): boolean {
    this.wake();
    if (this.fresh) return true;
    // without frame callbacks: a new picture at the render's own 30 fps while it plays
    if (this.frames || !this.playing || timeSec - this.last < 1 / 30) return false;
    this.last = timeSec;
    return true;
  }

  render(): void {
    if (this.disposed) return;
    this.wake();
    this.fresh = false;
    if (this.video.readyState >= 2 && this.playing) this.draw(this.video);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    clearInterval(this.watch);
    this.stopWaiting?.();
    this.video.pause();
    this.video.removeAttribute("src");
    this.video.replaceChildren();
    this.video.load();
    this.video.remove();
    this.canvas.width = this.canvas.height = 1;
  }
}
