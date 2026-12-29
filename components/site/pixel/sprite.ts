import { hex as parseHex, posed, skeleton, type Pose } from "pixelfx";

// Unsigned, so colours compare equal to what comes back out of a Uint32Array.
const hex = (c: string) => parseHex(c) >>> 0;

/**
 * Dresses pixelfx's grey stock fighter as the portfolio's avatar: white hoodie, dark jeans, yellow
 * sneakers, short dark hair and sunglasses.
 *
 * `posed()` caches one pixel list per pose and `act.draw()` reads that same list, so repainting the cached
 * list is enough to restyle him in every move.
 */
const INK = hex("#0e0c14");
const HOODIE = ["#fffdf6", "#ebe6db", "#cbc4ba", "#a39c98"].map((c) => hex(c));
const JEANS = ["#5b6b9a", "#46547f", "#354066", "#28304e"].map((c) => hex(c));
const SHOES = ["#ffe08a", "#ffcd42", "#e0a52a", "#b07c1c"].map((c) => hex(c));
const SKIN = ["#ffc79a", "#f9ad78", "#d98a58", "#b86d42"].map((c) => hex(c));

// The stock greys, light to dark: which one a pixel has says how lit it is.
const SHELL = ["#e4e6ec", "#b6b9c3", "#868995", "#5c5e6a"].map((c) => hex(c));
const CORE = ["#6e707c", "#4b4d58", "#34353f"].map((c) => hex(c));
const SEAM = hex("#2a2b33");
const MARK = hex("#f53cd1");

const HEAD_ROWS = [
  "....kkkkk...",
  "..kkhhhhhkk.",
  ".khhHHHhhhhk",
  ".khHHhhhhhhk",
  ".khhhhhhhhhk",
  ".khhhsssssSk",
  ".khhkkkkkkkk",
  ".kshgwggkgwk",
  ".kSsgggSkggk",
  "..kssssssssk",
  "..kSsssmmsk.",
  "...kSssssk..",
  "....kkkkk...",
];
const HEAD_COLORS: Record<string, number> = {
  k: INK,
  h: hex("#33211f"),
  H: hex("#523733"),
  s: SKIN[1],
  S: SKIN[2],
  g: hex("#17141c"),
  w: hex("#8d93a8"),
  m: hex("#7a3f2c"),
};
const HEAD: Array<[number, number, number]> = [];
HEAD_ROWS.forEach((row, y) =>
  [...row].forEach((ch, x) => ch !== "." && HEAD.push([x - 6, y - 8, HEAD_COLORS[ch]])),
);

const WAIST = 20;
const SHOE_TOP = 35;

const dressed = new WeakSet<object>();

/** Repaints the pixels of one pose. Safe to call every frame: each pose is only done once. */
export function dress(pose: Pose | null) {
  if (!pose) return;
  const r = posed(pose);
  if (dressed.has(r)) return;
  dressed.add(r);

  const { joints } = skeleton(pose);
  const hands = [joints.handN, joints.handF];

  for (let i = 0; i < r.n; i++) {
    const c = r.color[i];
    if (c === MARK) {
      r.color[i] = HOODIE[1];
      continue;
    }
    const shell = SHELL.indexOf(c);
    const core = CORE.indexOf(c);
    if (shell < 0 && core < 0 && c !== SEAM) continue; // ink, or whatever he is holding
    const row = r.src[i] >= 0 ? Math.floor(r.src[i] / 24) : -1;
    if (row < 0) continue;
    const isHand = hands.some((h) => Math.hypot(r.xs[i] - h[0], r.ys[i] - h[1]) < 2.3);
    const cloth = isHand ? SKIN : row >= SHOE_TOP ? SHOES : row >= WAIST ? JEANS : HOODIE;
    r.color[i] = cloth[shell >= 0 ? shell : c === SEAM ? 3 : Math.min(3, core + 1)];
  }

  // A bigger head than the stock one, so the hair and glasses read at this size.
  const hx = Math.round(joints.head[0]);
  const hy = Math.round(joints.head[1]);
  const n = r.n + HEAD.length;
  const xs = new Int16Array(n);
  const ys = new Int16Array(n);
  const color = new Uint32Array(n);
  const src = new Int16Array(n).fill(-1);
  xs.set(r.xs);
  ys.set(r.ys);
  color.set(r.color);
  src.set(r.src);
  HEAD.forEach(([x, y, c], i) => {
    xs[r.n + i] = hx + x;
    ys[r.n + i] = hy + y;
    color[r.n + i] = c;
  });
  Object.assign(r, { n, xs, ys, color, src });
}
