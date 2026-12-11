// Types for scene.js: the Deep Drive stadium from kylian.football (github.com/tommyngon/kylian-football),
// bundled into one file. Only what the portfolio uses is declared; see ../kylian.ts for how to rebuild it.
export type PlayerSpec = Record<string, unknown>;

export class SceneEngine {
  constructor(canvas: HTMLCanvasElement, cb: { onState: (s: string) => void; onMoveEnd: (id: string) => void });
  setSize(cssWidth: number, cssHeight?: number): void;
  setFont(family: string): void;
  setInputs(i: { spec: PlayerSpec; ballId: string; points: number; move: null; varCheck: boolean }): void;
  setReduced(reduced: boolean): void;
  setVisibility(visible: boolean, onscreen: boolean): void;
  destroy(): void;
}

export const DEFAULT_SPEC: PlayerSpec;
