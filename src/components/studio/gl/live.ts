// The animated sources a sheet can use in place of its still (`cover.live` in lib/work.ts).
import type { LiveKind } from "@/lib/work";
import { CDSource } from "./cd";
import { DialSource } from "./dial";
import { HuskSource } from "./husk";
import { KeysSource } from "./keys";
import { KylianSource } from "./kylian";
import { OrbSource } from "./orb";
import type { LiveSource } from "./seam";

export function createLiveSource(kind: LiveKind, cd?: string): LiveSource | null {
  if (kind === "cd") return cd ? CDSource.create(cd) : null;
  if (kind === "orb") return OrbSource.create(512, 640);
  if (kind === "husk") return HuskSource.create(1040, 1300);
  if (kind === "kylian") return KylianSource.create();
  return kind === "keys" ? KeysSource.create(800, 1000) : DialSource.create(800, 1000);
}
