"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import css from "./SpinningCD.module.css";

// One spinning CD: an 18 s render (540 frames) that loops on itself, on a transparent background.
// Safari takes the HEVC with alpha, the other browsers the VP9 WebM with alpha. Only the poster
// loads up front: the video is fetched a screen ahead and plays only while the disc is on screen.
// With reduced motion it never loads and the poster stays.
const DIR = "/work/cds";

export const cdFiles = (name: string) => ({
  hevc: `${DIR}/cd-${name}-hevc.mov`,
  webm: `${DIR}/cd-${name}.webm`,
  poster: `${DIR}/cd-${name}-poster.webp`,
});

export default function SpinningCD({ name, title, className }: { name: string; title: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [reduced, setReduced] = useState(false);
  const files = cdFiles(name);
  const attached = near && !reduced;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    // a busy main thread can batch several entries for the disc: the last one is the current state
    const ahead = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        setNear(true);
        ahead.disconnect();
      },
      { rootMargin: "100% 0px 100% 0px" },
    );
    const seen = new IntersectionObserver((es) => setOnScreen(es[es.length - 1].isIntersecting));
    ahead.observe(v);
    seen.observe(v);
    return () => {
      ahead.disconnect();
      seen.disconnect();
    };
  }, []);

  // the sources come and go with `attached`: load() picks one up, or falls back to the poster.
  // A layout effect, so it runs in the commit, before the browser starts a selection of its own.
  useLayoutEffect(() => {
    ref.current?.load();
  }, [attached]);

  useEffect(() => {
    const v = ref.current;
    if (!v || !attached) return;
    if (onScreen) {
      v.muted = true; // autoplay without a tap is only allowed muted
      v.play().catch(() => {}); // refused (e.g. Low Power Mode): the poster stays
    } else v.pause();
  }, [attached, onScreen]);

  return (
    <video
      ref={ref}
      className={className ? `${css.cd} ${className}` : css.cd}
      poster={files.poster}
      width={720}
      height={720}
      autoPlay
      loop
      muted
      playsInline
      preload="metadata"
      disablePictureInPicture
      disableRemotePlayback
      aria-label={`Spinning CD: ${title}`}
    >
      {attached ? (
        <>
          <source src={files.hevc} type='video/mp4; codecs="hvc1"' />
          <source src={files.webm} type="video/webm" />
        </>
      ) : null}
    </video>
  );
}
