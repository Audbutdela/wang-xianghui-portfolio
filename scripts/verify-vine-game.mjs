import {
  RADIUS as radius,
  difficultyLevels as levels,
  cells,
  cellKeys,
  keyOf,
  isEdge,
  pathFrom,
  chooseCatStep,
} from "../src/details/vine-rules.mjs";

if (cells.length !== 61 || cells.filter(isEdge).length !== 24) {
  throw new Error(
    "The board must contain 61 cells with all 24 outer cells treated as exits",
  );
}

const difficultySummary = [];

levels.forEach((level, levelIndex) => {
  if (level.layouts.length < 2)
    throw new Error(`${level.name} needs at least two layouts`);
  const blockedCounts = new Set();
  const solutionLengths = new Set();
  level.layouts.forEach((layout, layoutIndex) => {
    blockedCounts.add(layout.blocked.length);
    solutionLengths.add(layout.solution.length);
    let cat = [0, 0];
    const blocked = new Set(layout.blocked.map(keyOf));
    if (!pathFrom(cat, blocked))
      throw new Error(
        `${level.name} layout ${layoutIndex + 1} starts already closed`,
      );
    for (const move of layout.solution) {
      const moveKey = keyOf(move);
      if (
        !cellKeys.has(moveKey) ||
        isEdge(move) ||
        blocked.has(moveKey) ||
        moveKey === keyOf(cat)
      ) {
        throw new Error(
          `${level.name} layout ${layoutIndex + 1} contains an invalid move ${moveKey}`,
        );
      }
      blocked.add(moveKey);
      if (!pathFrom(cat, blocked)) return;
      const next = chooseCatStep(cat, blocked, level.smart);
      if (!next || isEdge(next))
        throw new Error(
          `${level.name} layout ${layoutIndex + 1} lets the cat escape`,
        );
      cat = next;
    }
    if (pathFrom(cat, blocked))
      throw new Error(
        `${level.name} layout ${layoutIndex + 1} solution does not close every edge path`,
      );
  });
  if (blockedCounts.size !== 1 || solutionLengths.size !== 1) {
    throw new Error(
      `${level.name} layouts must have a consistent difficulty profile`,
    );
  }
  difficultySummary.push({
    name: level.name,
    initialVines: [...blockedCounts][0],
    solutionMoves: [...solutionLengths][0],
  });
});

for (let index = 1; index < difficultySummary.length; index += 1) {
  const previous = difficultySummary[index - 1];
  const current = difficultySummary[index];
  if (
    current.initialVines >= previous.initialVines ||
    current.solutionMoves <= previous.solutionMoves
  ) {
    throw new Error(`${current.name} must be harder than ${previous.name}`);
  }
}

const profile = difficultySummary
  .map(
    ({ name, initialVines, solutionMoves }) =>
      `${name} ${initialVines} vines/${solutionMoves} moves`,
  )
  .join(" · ");
console.log(
  `PASS vine game: ${cells.length} cells, ${cells.filter(isEdge).length} edge exits · ${profile}`,
);
