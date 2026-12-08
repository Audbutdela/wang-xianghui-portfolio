export const RADIUS = 4;
const radius = RADIUS;
export const difficultyLevels = [
  {
    name: "入门",
    smart: 0,
    layouts: [
      {
        blocked: [
          [0, 2],
          [2, 1],
          [-1, -2],
          [-3, 3],
          [-3, 2],
          [-2, 0],
          [1, -1],
          [2, -2],
          [2, 0],
          [3, -1],
          [-1, 2],
          [1, 1],
          [-2, 3],
          [-2, -1],
          [-1, 3],
        ],
        solution: [
          [1, 0],
          [-2, 1],
          [0, -2],
          [1, -2],
        ],
      },
      {
        blocked: [
          [-1, -2],
          [2, 0],
          [-1, 3],
          [-3, 1],
          [2, -3],
          [3, -2],
          [-1, -1],
          [2, -2],
          [-3, 0],
          [0, -2],
          [0, -1],
          [-2, 3],
          [-2, -1],
          [0, 1],
          [3, -1],
        ],
        solution: [
          [2, 1],
          [1, 1],
          [0, 0],
          [1, -3],
        ],
      },
    ],
  },
  {
    name: "标准",
    smart: 1,
    layouts: [
      {
        blocked: [
          [0, -2],
          [2, -3],
          [3, -2],
          [2, -2],
          [0, 3],
          [-2, -1],
          [1, 2],
          [1, -2],
          [-1, 2],
          [1, 1],
          [-1, -1],
          [1, 0],
          [3, -3],
          [-1, -2],
        ],
        solution: [
          [-2, 1],
          [-2, 0],
          [-2, 2],
          [0, 2],
          [1, -1],
        ],
      },
      {
        blocked: [
          [1, 1],
          [0, 2],
          [1, 0],
          [0, 3],
          [1, -3],
          [2, 1],
          [3, 0],
          [3, -3],
          [1, 2],
          [0, 1],
          [0, -2],
          [-2, 2],
          [0, -1],
          [0, -3],
        ],
        solution: [
          [-1, 0],
          [3, -2],
          [3, -1],
          [2, -3],
          [0, 0],
        ],
      },
    ],
  },
  {
    name: "挑战",
    smart: 2,
    layouts: [
      {
        blocked: [
          [2, -2],
          [-1, 0],
          [1, 1],
          [0, 3],
          [3, 0],
          [3, -1],
          [-3, 0],
          [2, 1],
          [-1, 1],
          [-3, 1],
          [-2, 3],
          [0, -3],
          [-3, 3],
        ],
        solution: [
          [0, -1],
          [2, -1],
          [-1, 3],
          [1, 2],
          [-2, 2],
          [1, -1],
        ],
      },
      {
        blocked: [
          [3, -3],
          [-2, -1],
          [-2, 0],
          [-2, 3],
          [1, 1],
          [3, -1],
          [-3, 0],
          [-2, 2],
          [1, -2],
          [0, -3],
          [0, 1],
          [-3, 2],
          [1, 2],
        ],
        solution: [
          [1, 0],
          [-1, -1],
          [-3, 1],
          [-1, 2],
          [0, -1],
          [1, -1],
        ],
      },
    ],
  },
];
const directions = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, -1],
  [-1, 1],
];
export const keyOf = ([q, r]) => `${q},${r}`;
export const distance = ([q, r]) =>
  Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
export const cells = [];

for (let r = -radius; r <= radius; r += 1) {
  const qMin = Math.max(-radius, -r - radius);
  const qMax = Math.min(radius, -r + radius);
  for (let q = qMin; q <= qMax; q += 1) cells.push([q, r]);
}

export const cellKeys = new Set(cells.map(keyOf));
export const isEdge = (position) => distance(position) === radius;
export const neighbors = ([q, r]) =>
  directions
    .map(([dq, dr]) => [q + dq, r + dr])
    .filter((position) => cellKeys.has(keyOf(position)));

export function pathFrom(start, blocked) {
  const queue = [[start]];
  const seen = new Set([keyOf(start)]);
  while (queue.length) {
    const path = queue.shift();
    const current = path.at(-1);
    if (isEdge(current)) return path;
    for (const next of neighbors(current)) {
      const nextKey = keyOf(next);
      if (!blocked.has(nextKey) && !seen.has(nextKey)) {
        seen.add(nextKey);
        queue.push([...path, next]);
      }
    }
  }
  return null;
}

function reachableSize(start, blocked) {
  const queue = [start];
  const seen = new Set([keyOf(start)]);
  while (queue.length) {
    for (const next of neighbors(queue.shift())) {
      const nextKey = keyOf(next);
      if (!blocked.has(nextKey) && !seen.has(nextKey)) {
        seen.add(nextKey);
        queue.push(next);
      }
    }
  }
  return seen.size;
}

export function chooseCatStep(start, blocked, smart) {
  const direct = pathFrom(start, blocked);
  if (!direct || direct.length < 2) return null;
  if (!smart) return direct[1];
  const options = neighbors(start)
    .filter((position) => !blocked.has(keyOf(position)))
    .map((position, index) => {
      const path = pathFrom(position, blocked);
      return path
        ? {
            position,
            index,
            length: path.length,
            freedom: neighbors(position).filter(
              (next) => !blocked.has(keyOf(next)),
            ).length,
            space: reachableSize(position, blocked),
          }
        : null;
    })
    .filter(Boolean);
  if (!options.length) return null;
  const shortest = Math.min(...options.map((option) => option.length));
  const candidates = options.filter((option) => option.length === shortest);
  candidates.sort((a, b) =>
    smart === 1
      ? b.freedom - a.freedom || a.index - b.index
      : b.space - a.space || b.freedom - a.freedom || a.index - b.index,
  );
  return candidates[0].position;
}
