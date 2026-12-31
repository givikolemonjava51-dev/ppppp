// the place the challenge is seen from, shared by the 3D court and the flat one: p position, t looks at, f angle, s / n where it sits on wide / narrow screens, w how far back, np and nf the place and angle on narrow ones
// how much wider the lens gets so the court fits next to the words (wide) or above them (narrow)
export const lens = (W, H) => Math.max(1, W <= 860 ? 1.02 * H / Math.min(W, 420) : 1.5 * H / W);
export const VIEW = { p: [0, 16.5, 15], t: [0, 0, -.2], f: 48, s: [.2, .02], n: [0, .27], d: [0, 0, 0], w: .35, np: [0, 14, 19], nf: 35 };
