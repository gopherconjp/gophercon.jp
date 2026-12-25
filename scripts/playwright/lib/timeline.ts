import type { Page } from "playwright-core";

import type { VideoSpec } from "./spec.ts";
import { frameMs } from "./spec.ts";

export interface FrameDriver {
  page: Page;
  spec: VideoSpec;
}

export const createTimeline = (page: Page, spec: VideoSpec): FrameDriver => ({ page, spec });

declare global {
  var playwrightClock: WeakMap<Animation, number> | undefined;
}

const driveClock = (page: Page, mode: number | "reset" | null): Promise<void> =>
  page.evaluate((step: number | "reset" | null) => {
    const store = globalThis;
    if (step === "reset") {
      store.playwrightClock = new WeakMap<Animation, number>();
      return;
    }
    if (!(store.playwrightClock instanceof WeakMap)) {
      store.playwrightClock = new WeakMap<Animation, number>();
    }
    const elapsed: WeakMap<Animation, number> = store.playwrightClock;

    for (const animation of document.getAnimations()) {
      try {
        if (animation.playState !== "paused") {
          animation.pause();
        }

        const prev = elapsed.get(animation);
        if (prev === undefined) {
          animation.currentTime = 0;
          elapsed.set(animation, 0);
        } else if (typeof step === "number") {
          const next = prev + step;
          animation.currentTime = next;
          elapsed.set(animation, next);
        }
      } catch {
        // Ignore non-seekable animations (e.g. finished transitions).
      }
    }

    document.body?.getBoundingClientRect();
  }, mode);

// Register animations created since the last frame without advancing time.
export const syncClock = (timeline: FrameDriver): Promise<void> => driveClock(timeline.page, null);

export const advanceClock = (timeline: FrameDriver, frames = 1): Promise<void> =>
  driveClock(timeline.page, frames * frameMs(timeline.spec));

export const resetClock = (timeline: FrameDriver): Promise<void> =>
  driveClock(timeline.page, "reset");
