// V15 engine-independent chapter state. Positions use Blender XY ground plane.
export function createChapter(spec) {
  const objectives = spec.objectives;
  if (!Array.isArray(objectives) || !objectives.length) throw Error("Missing objectives");
  const byId = new Map(objectives.map(o => [o.id,o]));
  if (byId.size !== objectives.length) throw Error("Duplicate objectives");
  let id = objectives[0].id, completed = false;
  const visited = [];
  function update(x,y) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || completed) return null;
    const o = byId.get(id);
    if (!o || Math.hypot(x-o.position[0],y-o.position[1]) > o.radius) return null;
    visited.push(o.id);
    if (o.next === null) { completed=true; id=null; }
    else { if (!byId.has(o.next)) throw Error("Unknown objective"); id=o.next; }
    return {type:completed?"chapter_complete":"objective_complete", objective:o.id, next:id};
  }
  return {update, snapshot:()=>({objective:id,completed,visited:[...visited]}),
    current:()=>completed?null:byId.get(id)};
}
// Blender (x,y,z) -> glTF (x,z,-y); inverse for game world coordinates.
export function gltfToBlender(x,y,z) { return [x,-z,y]; }
export function inBounds(spec,x,y) {
  const [xmin,xmax,ymin,ymax]=spec.walk_bounds;
  return x>=xmin && x<=xmax && y>=ymin && y<=ymax;
}
