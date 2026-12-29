// Engine-independent Rephidim objective controller. Positions use Blender Z-up.
export function createChapterController(chapter) {
  const objectives = chapter.objectives;
  if (!Array.isArray(objectives) || !objectives.length) throw new Error("Missing objectives");
  const byId = new Map(objectives.map(o => [o.id, o]));
  if (byId.size !== objectives.length) throw new Error("Duplicate objective");
  const visited = new Set();
  let cursor = objectives[0].id;
  while (cursor !== null) {
    if (!byId.has(cursor) || visited.has(cursor)) throw new Error("Invalid objective chain");
    visited.add(cursor);
    cursor = byId.get(cursor).next;
  }
  if (visited.size !== objectives.length) throw new Error("Unreachable objective");
  let current = objectives[0].id;
  const completed = [];
  return {
    get current() { return current === null ? null : byId.get(current); },
    get finished() { return current === null; },
    get completed() { return [...completed]; },
    reset() { current = objectives[0].id; completed.length = 0; },
    update(position) {
      if (current === null) return null;
      if (!Array.isArray(position) || position.length !== 3 || !position.every(Number.isFinite)) throw new Error("Invalid position");
      const o = byId.get(current);
      const distance = Math.hypot(position[0]-o.position[0], position[1]-o.position[1], position[2]-o.position[2]);
      if (distance > o.radius) return null;
      completed.push(current); current = o.next;
      return { completed: o.id, next: current, finished: current === null };
    }
  };
}
// Blender (x,y,z) to a Y-up right-handed engine (x,z,-y), and inverse.
export const toYUp = ([x,y,z]) => [x,z,-y];
export const fromYUp = ([x,y,z]) => [x,-z,y];
