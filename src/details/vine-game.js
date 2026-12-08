import {
  RADIUS,
  difficultyLevels,
  keyOf,
  distance,
  isEdge,
  neighbors,
  pathFrom,
  chooseCatStep,
} from "./vine-rules.mjs";
import { createRoundScheduler } from "./round-scheduler.mjs";

const vineGame = document.getElementById("vineGame");
if (vineGame) {
  const { schedule, clear: clearScheduled } = createRoundScheduler();
  const OUTER_RADIUS = RADIUS;
  const board = document.getElementById("vineBoard");
  const links = document.getElementById("vineLinks");
  const cat = document.getElementById("catPlayer");
  const score = document.getElementById("gameScore");
  const complete = document.getElementById("gameComplete");
  const resultTitle = document.getElementById("gameResultTitle");
  const resultCopy = document.getElementById("gameResultCopy");
  const bloom = document.getElementById("gameBloom");
  const again = document.getElementById("gameAgain");
  const hint = document.getElementById("gameHint");
  const contactInfo = document.getElementById("contactInfo");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const svgNS = "http://www.w3.org/2000/svg";
  let cells = [];
  let cellMap = new Map();
  let blocked = new Set();
  let catAt = [0, 0];
  let planted = 0;
  let done = false;
  let moving = false;
  let queuedCell = null;
  let targetedCell = null;
  let hintedCell = null;
  let currentLayout = null;
  let moveHistory = [];
  let difficultyIndex = 0;
  let roundWon = false;
  let tileWidth = 48;
  let tileHeight = 56;
  const shortestPath = () => pathFrom(catAt, blocked);
  const solutionWorks = (layout) => {
    let simulatedCat = [0, 0];
    const simulatedBlocked = new Set(layout.blocked.map(keyOf));
    for (const move of layout.solution) {
      const moveKey = keyOf(move);
      if (
        simulatedBlocked.has(moveKey) ||
        moveKey === keyOf(simulatedCat) ||
        isEdge(move)
      )
        return false;
      simulatedBlocked.add(moveKey);
      if (!pathFrom(simulatedCat, simulatedBlocked)) return true;
      const next = chooseCatStep(
        simulatedCat,
        simulatedBlocked,
        difficultyLevels[difficultyIndex].smart,
      );
      if (!next || isEdge(next)) return false;
      simulatedCat = next;
    }
    return !pathFrom(simulatedCat, simulatedBlocked);
  };
  const positionOf = ([q, r]) => ({
    x: board.clientWidth / 2 + (q + r / 2) * tileWidth,
    y: board.clientHeight / 2 + r * tileHeight * 0.75,
  });
  const renderLinks = (newKey = "") => {
    links.replaceChildren();
    cells.forEach(({ button, q, r }) => {
      const degree = blocked.has(keyOf([q, r]))
        ? neighbors([q, r]).filter((pos) => blocked.has(keyOf(pos))).length
        : 0;
      button.classList.toggle("is-connected", degree > 0);
      button.classList.toggle("is-cluster", degree > 1);
    });
    const drawn = new Set();
    blocked.forEach((fromKey) => {
      const from = fromKey.split(",").map(Number);
      neighbors(from).forEach((to) => {
        const toKey = keyOf(to);
        if (!blocked.has(toKey)) return;
        const pair = [fromKey, toKey].sort().join("|");
        if (drawn.has(pair)) return;
        drawn.add(pair);
        const fresh = Boolean(
          newKey && (fromKey === newKey || toKey === newKey),
        );
        const a = positionOf(from);
        const b = positionOf(to);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const length = Math.hypot(dx, dy);
        const ux = dx / length;
        const uy = dy / length;
        const trim = tileWidth * 0.34;
        const sx = a.x + ux * trim;
        const sy = a.y + uy * trim;
        const ex = b.x - ux * trim;
        const ey = b.y - uy * trim;
        const mx = (sx + ex) / 2;
        const my = (sy + ey) / 2;
        const curveX = mx + uy * tileWidth * 0.15;
        const curveY = my - ux * tileWidth * 0.15;
        const d = `M ${sx} ${sy} Q ${curveX} ${curveY} ${ex} ${ey}`;
        const group = document.createElementNS(svgNS, "g");
        ["bed", "shadow", "body", "highlight"].forEach((layer) => {
          const path = document.createElementNS(svgNS, "path");
          path.setAttribute("d", d);
          path.setAttribute("pathLength", "1");
          path.setAttribute(
            "class",
            `vine-link vine-link-${layer}${fresh ? " is-new" : ""}`,
          );
          group.appendChild(path);
        });
        const node = document.createElementNS(svgNS, "circle");
        node.setAttribute("class", `vine-link-node${fresh ? " is-new" : ""}`);
        node.setAttribute("cx", `${curveX}`);
        node.setAttribute("cy", `${curveY}`);
        node.setAttribute("r", `${tileWidth * 0.043}`);
        group.appendChild(node);
        const flower = document.createElementNS(svgNS, "g");
        flower.setAttribute(
          "class",
          `vine-link-flower${fresh ? " is-new" : ""}`,
        );
        for (let petalIndex = 0; petalIndex < 5; petalIndex += 1) {
          const angle = (petalIndex * Math.PI * 2) / 5 - Math.PI / 2;
          const petal = document.createElementNS(svgNS, "ellipse");
          petal.setAttribute("class", "vine-link-petal");
          petal.setAttribute(
            "cx",
            `${curveX + Math.cos(angle) * tileWidth * 0.045}`,
          );
          petal.setAttribute(
            "cy",
            `${curveY + Math.sin(angle) * tileWidth * 0.045}`,
          );
          petal.setAttribute("rx", `${tileWidth * 0.024}`);
          petal.setAttribute("ry", `${tileWidth * 0.045}`);
          petal.setAttribute(
            "transform",
            `rotate(${(angle * 180) / Math.PI + 90} ${curveX + Math.cos(angle) * tileWidth * 0.045} ${curveY + Math.sin(angle) * tileWidth * 0.045})`,
          );
          flower.appendChild(petal);
        }
        const core = document.createElementNS(svgNS, "circle");
        core.setAttribute("class", "vine-link-flower-core");
        core.setAttribute("cx", `${curveX}`);
        core.setAttribute("cy", `${curveY}`);
        core.setAttribute("r", `${tileWidth * 0.025}`);
        flower.appendChild(core);
        group.appendChild(flower);
        links.appendChild(group);
      });
    });
  };
  const layout = () => {
    const width = Math.min(560, vineGame.clientWidth - 18);
    const span = OUTER_RADIUS * 2 + 1;
    tileWidth = width / (span + 0.08);
    tileHeight = tileWidth * 1.1547;
    const height = tileHeight * (1 + OUTER_RADIUS * 1.5);
    board.style.width = `${width}px`;
    board.style.height = `${height}px`;
    links.setAttribute("viewBox", `0 0 ${width} ${height}`);
    board.style.setProperty("--cat-size", `${tileWidth * 1.2}px`);
    cells.forEach(({ button, q, r }) => {
      const pos = positionOf([q, r]);
      button.style.left = `${pos.x}px`;
      button.style.top = `${pos.y}px`;
      button.style.width = `${tileWidth * 0.96}px`;
      button.style.height = `${tileHeight * 0.96}px`;
    });
    const catPos = positionOf(catAt);
    cat.style.left = `${catPos.x}px`;
    cat.style.top = `${catPos.y}px`;
    renderLinks();
  };
  const finish = (won) => {
    done = true;
    roundWon = won;
    moving = false;
    queuedCell?.button.classList.remove("is-pending");
    queuedCell = null;
    vineGame.classList.toggle("is-lost", !won);
    bloom.textContent = won ? "🐾" : "↟";
    resultTitle.textContent = won ? "围住啦，小猫留下了" : "小猫跑掉了";
    const nextLevel =
      difficultyLevels[
        Math.min(difficultyIndex + 1, difficultyLevels.length - 1)
      ];
    resultCopy.textContent = won
      ? difficultyIndex < difficultyLevels.length - 1
        ? `完成${difficultyLevels[difficultyIndex].name}档，下一局进入${nextLevel.name}档。`
        : "藤蔓已经连成围栏，小猫开心地留下来陪你。"
      : "小猫从森林边缘溜走了，再按当前难度试一次。";
    again.textContent =
      won && difficultyIndex < difficultyLevels.length - 1
        ? `进入${nextLevel.name}档`
        : "再来一局";
    const reveal = () => {
      vineGame.classList.add("is-complete");
      complete.setAttribute("aria-hidden", "false");
    };
    if (won) {
      renderLinks();
      score.textContent = `${difficultyLevels[difficultyIndex].name}档完成 · 小猫正在庆祝`;
      cells
        .filter(({ q, r }) => blocked.has(keyOf([q, r])))
        .forEach(({ button, q, r }, index) =>
          button.style.setProperty(
            "--win-delay",
            `${Math.min(0.72, distance([q - catAt[0], r - catAt[1]]) * 0.09 + index * 0.012)}s`,
          ),
        );
      vineGame.classList.add("is-winning");
      schedule(reveal, reduced ? 0 : 1800);
    } else schedule(reveal, reduced ? 0 : 320);
  };
  const updateCatCell = () =>
    cells.forEach(({ button, q, r }) =>
      button.classList.toggle("is-cat", q === catAt[0] && r === catAt[1]),
    );
  const reactCat = (plantedAt) => {
    const plantedPos = positionOf(plantedAt);
    const catPos = positionOf(catAt);
    cat.style.setProperty(
      "--cat-look",
      `${Math.max(-8, Math.min(8, (plantedPos.x - catPos.x) * 0.12))}deg`,
    );
    cat.classList.remove("is-alert");
    schedule(() => cat.classList.add("is-alert"), 0);
    schedule(() => cat.classList.remove("is-alert"), reduced ? 0 : 430);
  };
  const clearHint = () => {
    hintedCell?.button.classList.remove("is-hint");
    hintedCell = null;
  };
  const moveCat = (next) => {
    catAt = next;
    updateCatCell();
    const pos = positionOf(catAt);
    cat.classList.add("is-hopping");
    cat.style.left = `${pos.x}px`;
    cat.style.top = `${pos.y}px`;
    schedule(
      () => {
        cat.classList.remove("is-hopping");
        moving = false;
        if (isEdge(catAt)) {
          finish(false);
          return;
        }
        const route = shortestPath();
        score.textContent = `已种下 ${planted} 株 · 距边缘 ${Math.max(1, (route?.length || 2) - 1)} 格`;
        const queued = queuedCell;
        queuedCell = null;
        if (queued) {
          queued.button.classList.remove("is-pending");
          plant(queued);
        }
      },
      reduced ? 0 : 340,
    );
  };
  const plant = ({ button, q, r }) => {
    const cellKey = keyOf([q, r]);
    if (
      done ||
      blocked.has(cellKey) ||
      isEdge([q, r]) ||
      (q === catAt[0] && r === catAt[1])
    )
      return;
    if (moving) {
      queuedCell?.button.classList.remove("is-pending");
      queuedCell = { button, q, r };
      button.classList.add("is-pending");
      score.textContent = "已记录下一步 · 等小猫落地";
      return;
    }
    clearHint();
    moving = true;
    blocked.add(cellKey);
    moveHistory.push([q, r]);
    planted += 1;
    button.disabled = true;
    button.classList.remove("is-pending");
    button.classList.add("is-blocked", "is-new");
    const connected = neighbors([q, r])
      .filter((pos) => blocked.has(keyOf(pos)))
      .map((pos) => cellMap.get(keyOf(pos)).button);
    const joining = connected.length ? [button, ...connected] : [];
    joining.forEach((item) => item.classList.add("is-joining"));
    renderLinks(cellKey);
    reactCat([q, r]);
    schedule(
      () => joining.forEach((item) => item.classList.remove("is-joining")),
      480,
    );
    schedule(() => button.classList.remove("is-new"), 480);
    const path = shortestPath();
    if (!path) {
      schedule(() => finish(true), reduced ? 0 : 620);
      return;
    }
    const next = chooseCatStep(
      catAt,
      blocked,
      difficultyLevels[difficultyIndex].smart,
    );
    if (!next) {
      schedule(() => finish(true), reduced ? 0 : 620);
      return;
    }
    score.textContent = `已种下 ${planted} 株 · 小猫行动`;
    schedule(() => moveCat(next), reduced ? 0 : 130);
  };
  const reset = (advance = false) => {
    clearScheduled();
    cat.classList.remove("is-hopping", "is-alert");
    if (advance && roundWon)
      difficultyIndex = Math.min(
        difficultyIndex + 1,
        difficultyLevels.length - 1,
      );
    done = false;
    roundWon = false;
    moving = false;
    queuedCell = null;
    targetedCell = null;
    clearHint();
    moveHistory = [];
    planted = 0;
    catAt = [0, 0];
    blocked = new Set();
    again.textContent = "再来一局";
    vineGame.classList.remove("is-complete", "is-lost", "is-winning");
    complete.setAttribute("aria-hidden", "true");
    score.textContent = `${difficultyLevels[difficultyIndex].name}档 · 选择一格种下藤蔓`;
    cells.forEach(({ button, q, r }) => {
      button.disabled = isEdge([q, r]);
      button.classList.remove(
        "is-blocked",
        "is-new",
        "is-cat",
        "is-connected",
        "is-cluster",
        "is-joining",
        "is-pending",
        "is-targeted",
        "is-hint",
      );
      button.classList.toggle("is-exit", isEdge([q, r]));
    });
    const layouts =
      difficultyLevels[difficultyIndex].layouts.filter(solutionWorks);
    currentLayout =
      layouts[Math.floor(Math.random() * layouts.length)] ||
      difficultyLevels[difficultyIndex].layouts[0];
    currentLayout.blocked.forEach(([q, r]) => {
      const item = cellMap.get(keyOf([q, r]));
      blocked.add(keyOf([q, r]));
      item.button.disabled = true;
      item.button.classList.add("is-blocked");
    });
    updateCatCell();
    layout();
  };
  const addCell = (q, r, label) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "vine-cell";
    button.dataset.q = q;
    button.dataset.r = r;
    button.setAttribute("role", "gridcell");
    button.setAttribute("aria-label", label);
    const cell = { button, q, r };
    button.addEventListener("click", () => plant(cell));
    board.insertBefore(button, cat);
    cells.push(cell);
    cellMap.set(keyOf([q, r]), cell);
  };
  for (let r = -RADIUS; r <= RADIUS; r += 1) {
    const qMin = Math.max(-RADIUS, -r - RADIUS);
    const qMax = Math.min(RADIUS, -r + RADIUS);
    let column = 0;
    for (let q = qMin; q <= qMax; q += 1) {
      addCell(q, r, `第 ${r + RADIUS + 1} 行第 ${column + 1} 格，种下藤蔓`);
      column += 1;
    }
  }
  const cellAtPoint = (clientX, clientY) => {
    const rect = board.getBoundingClientRect();
    const point = { x: clientX - rect.left, y: clientY - rect.top };
    let nearest = null;
    let best = Infinity;
    cells.forEach((cell) => {
      const pos = positionOf([cell.q, cell.r]);
      const gap = Math.hypot(point.x - pos.x, point.y - pos.y);
      if (gap < best) {
        best = gap;
        nearest = cell;
      }
    });
    return best <= tileWidth * 0.62 ? nearest : null;
  };
  const showTarget = (cell) => {
    if (targetedCell === cell) return;
    targetedCell?.button.classList.remove("is-targeted");
    targetedCell = cell;
    if (
      cell &&
      !cell.button.disabled &&
      !cell.button.classList.contains("is-cat")
    )
      cell.button.classList.add("is-targeted");
  };
  board.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "touch")
      showTarget(cellAtPoint(event.clientX, event.clientY));
  });
  board.addEventListener("pointerleave", () => showTarget(null));
  board.addEventListener(
    "click",
    (event) => {
      if (event.detail === 0) return;
      event.preventDefault();
      event.stopPropagation();
      const cell = cellAtPoint(event.clientX, event.clientY);
      if (cell) plant(cell);
    },
    true,
  );
  const showHint = () => {
    if (done || moving || !currentLayout) return;
    clearHint();
    const follows = moveHistory.every(
      (move, index) =>
        keyOf(move) === keyOf(currentLayout.solution[index] || [99, 99]),
    );
    if (!follows) {
      score.textContent = "路线已变化 · 重新开始后可继续提示";
      return;
    }
    const next = currentLayout.solution[moveHistory.length];
    if (!next) {
      score.textContent = "继续封住小猫通往外圈的路线";
      return;
    }
    hintedCell = cellMap.get(keyOf(next));
    if (
      !hintedCell ||
      hintedCell.button.disabled ||
      hintedCell.button.classList.contains("is-cat")
    ) {
      score.textContent = "小猫改变了路线 · 请重新开始";
      return;
    }
    hintedCell.button.classList.add("is-hint");
    score.textContent = "提示：试试发光的苔藓格";
  };
  new ResizeObserver(layout).observe(vineGame);
  document
    .getElementById("gameReset")
    .addEventListener("click", () => reset(false));
  hint.addEventListener("click", showHint);
  again.addEventListener("click", () => reset(roundWon));
  document
    .getElementById("gameContactButton")
    .addEventListener("click", () =>
      contactInfo?.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "start",
      }),
    );
  reset();
  if (new URLSearchParams(location.search).has("game"))
    schedule(
      () => vineGame.scrollIntoView({ behavior: "auto", block: "center" }),
      0,
    );
}
