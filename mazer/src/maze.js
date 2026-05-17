// Procedural maze generator using recursive backtracking.
// Each cell stores which of its 4 walls are open: { n, e, s, w }.
// Coordinate system: x = column, y = row. (0,0) is top-left.

export const DIR = {
  N: { dx: 0, dy: -1, wall: 'n', opp: 's' },
  E: { dx: 1, dy: 0, wall: 'e', opp: 'w' },
  S: { dx: 0, dy: 1, wall: 's', opp: 'n' },
  W: { dx: -1, dy: 0, wall: 'w', opp: 'e' },
};

export const DIRS = [DIR.N, DIR.E, DIR.S, DIR.W];

export function generateMaze(cols, rows, rng = Math.random) {
  const cells = [];
  for (let y = 0; y < rows; y++) {
    const row = [];
    for (let x = 0; x < cols; x++) {
      row.push({ x, y, n: false, e: false, s: false, w: false, visited: false });
    }
    cells.push(row);
  }

  const stack = [];
  const start = cells[0][0];
  start.visited = true;
  stack.push(start);

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const neighbors = [];
    for (const dir of DIRS) {
      const nx = current.x + dir.dx;
      const ny = current.y + dir.dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && !cells[ny][nx].visited) {
        neighbors.push({ dir, cell: cells[ny][nx] });
      }
    }

    if (neighbors.length === 0) {
      stack.pop();
      continue;
    }

    const pick = neighbors[Math.floor(rng() * neighbors.length)];
    current[pick.dir.wall] = true;
    pick.cell[pick.dir.opp] = true;
    pick.cell.visited = true;
    stack.push(pick.cell);
  }

  return {
    cols,
    rows,
    cells,
    entrance: { x: 0, y: 0 },
    exit: { x: cols - 1, y: rows - 1 },
  };
}

export function openDirsAt(maze, x, y) {
  const cell = maze.cells[y][x];
  const out = [];
  if (cell.n) out.push(DIR.N);
  if (cell.e) out.push(DIR.E);
  if (cell.s) out.push(DIR.S);
  if (cell.w) out.push(DIR.W);
  return out;
}

// Breadth-first search returning distance from (sx,sy) to every cell.
// Used to let smart birds prefer cells closer to the exit.
export function bfsDistances(maze, sx, sy) {
  const dist = Array.from({ length: maze.rows }, () => new Array(maze.cols).fill(-1));
  dist[sy][sx] = 0;
  const queue = [[sx, sy]];
  while (queue.length > 0) {
    const [x, y] = queue.shift();
    for (const dir of openDirsAt(maze, x, y)) {
      const nx = x + dir.dx;
      const ny = y + dir.dy;
      if (dist[ny][nx] === -1) {
        dist[ny][nx] = dist[y][x] + 1;
        queue.push([nx, ny]);
      }
    }
  }
  return dist;
}
