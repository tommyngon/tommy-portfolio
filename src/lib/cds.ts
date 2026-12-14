// The spinning CD renders in /public/work/cds/, shared by the project page (SpinningCD) and the
// column's live cover (gl/cd.ts).

const DIR = "/work/cds";

export const cdFiles = (name: string) => ({
  hevc: `${DIR}/cd-${name}-hevc.mov`, // Safari: HEVC with alpha
  webm: `${DIR}/cd-${name}.webm`, // everyone else: VP9 with alpha
  poster: `${DIR}/cd-${name}-poster.webp`,
});

const GESTURES = ["pointerdown", "keydown", "touchend"] as const;

// Play a muted video now if the browser allows it. If it refuses (Safari in Low Power Mode
// blocks autoplay), try again on the first tap, click or key on the page, which it does allow.
// `done` runs once it plays or is given up on. Returns a function that stops waiting.
export function playWhenAllowed(v: HTMLVideoElement, done?: () => void): () => void {
  let waiting = false;
  let over = false;
  const finish = () => {
    if (over) return;
    over = true;
    if (waiting) for (const g of GESTURES) window.removeEventListener(g, retry, true);
    done?.();
  };
  const retry = () => {
    v.play().then(finish, () => {});
  };
  v.muted = true;
  v.play().then(finish, () => {
    if (over) return;
    waiting = true;
    for (const g of GESTURES) window.addEventListener(g, retry, true);
  });
  return finish;
}
