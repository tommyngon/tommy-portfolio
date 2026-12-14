"use client";
import { useEffect, useRef, useState } from "react";
import type { CD } from "@/lib/work";
import SpinningCD from "./SpinningCD";
import css from "./CDColumn.module.css";

// The project column for a set of CDs: one disc per row, at the image column's width and gap,
// with the same caption bottom-right naming the disc that is crossing the middle of the screen.
export default function CDColumn({ cds }: { cds: CD[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<number | null>(null);
  const [label, setLabel] = useState(0); // stays put while the caption fades out

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          const i = Number((e.target as HTMLElement).dataset.index);
          if (e.isIntersecting) {
            setCurrent(i);
            setLabel(i);
          } else setCurrent((c) => (c === i ? null : c));
        }
      },
      { rootMargin: "-48% 0px -48% 0px" },
    );
    root.querySelectorAll("[data-cd]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [cds]);

  return (
    <div ref={rootRef} className={css.column}>
      {cds.map((cd, i) => (
        <div key={cd.name} data-cd data-index={i} className={css.item}>
          <SpinningCD name={cd.name} title={cd.title} />
        </div>
      ))}
      <p className={`${css.caption} ui-caps`} aria-hidden="true" data-on={current !== null ? "" : undefined}>
        {cds[label]?.title}
      </p>
    </div>
  );
}
