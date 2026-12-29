// pixelfx ships plain JavaScript; these are the parts of it this site uses.
declare module "pixelfx" {
  export type Pose = Record<string, number | string | boolean | undefined>;
  export interface Frame {
    w: number;
    h: number;
    ox: number;
    oy: number;
    color: Uint32Array;
    light: Uint32Array;
  }
  export interface FxModule {
    meta: { size: [number, number]; origin: [number, number]; duration: number; loop: boolean };
    act?: { target?: { x: number }; hits?: Array<{ t: number; push?: number }> };
  }
  export type FxOptions = { x?: number; y?: number; seed?: number; light?: number } & Record<string, unknown>;
  export interface Fx {
    update(dt: number): void;
    draw(frame: Frame, layer?: "back" | "front"): void;
    done(): boolean;
  }
  export interface Act {
    readonly t: number;
    readonly shake: [number, number];
    readonly pose: Pose | null;
    update(dt: number): void;
    draw(frame: Frame, opts?: { body?: boolean; target?: boolean }): void;
    done(): boolean;
  }
  export interface PosedPixels {
    n: number;
    xs: Int16Array;
    ys: Int16Array;
    color: Uint32Array;
    src: Int16Array;
  }
  export interface Painter {
    place(x: number, y: number): Painter;
    text(s: string, x: number, y: number, color: number, opts?: Record<string, unknown>): void;
  }
  export class Target {
    constructor(x: number, seed?: number);
    step(dt: number): void;
    draw(color: Uint32Array, w: number, h: number, x: number, y: number, flip: boolean): void;
  }
  export const STAND: Pose;
  export const READY: Pose;
  export const PAL: Record<string, string[]>;
  export function hex(color: string): number;
  export function posed(pose: Pose): PosedPixels;
  export function skeleton(pose: Pose): { joints: Record<string, [number, number, number]> };
  export function createFrame(w: number, h: number): Frame;
  export function clearFrame(frame: Frame): Frame;
  export function painterFor(frame: Frame): Painter;
  export function createFx(mod: FxModule, opts?: FxOptions): Fx;
  export function createAct(mod: FxModule, opts?: FxOptions): Act;
  export function composite(frame: Frame, out: Uint8ClampedArray, bg: number | null, lightK?: number): Uint8ClampedArray;
}

declare module "pixelfx/fx/*" {
  export const meta: import("pixelfx").FxModule["meta"];
  export const act: import("pixelfx").FxModule["act"];
}
