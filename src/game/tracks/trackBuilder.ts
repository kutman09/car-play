import {
  BufferGeometry,
  Float32BufferAttribute,
  CatmullRomCurve3,
  Vector3,
} from "three";
import type { Track } from "../../types/game";
export function buildTrack(track: Track) {
  const curve = new CatmullRomCurve3(
    track.points.map((p) => new Vector3(p[0], 0, p[1])),
    true,
    "catmullrom",
    0.35,
  );
  const samples = 320;
  const points = Array.from({ length: samples }, (_, i) =>
    curve.getPointAt(i / samples),
  );
  const tangents = Array.from({ length: samples }, (_, i) =>
    curve.getTangentAt(i / samples),
  );
  function ribbon(offset: number, width: number, y: number) {
    const vertices: number[] = [],
      uv: number[] = [],
      indices: number[] = [];
    for (let i = 0; i <= samples; i++) {
      const p = points[i % samples],
        t = tangents[i % samples];
      for (const side of [-0.5, 0.5]) {
        const d = offset + side * width;
        vertices.push(p.x + t.z * d, y, p.z - t.x * d);
        uv.push(side + 0.5, i / 8);
      }
      if (i < samples) {
        const a = i * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }
  return {
    curve,
    points,
    tangents,
    length: curve.getLength(),
    road: ribbon(0, track.width, 0.025),
    left: ribbon(track.width / 2 + 0.65, 1.3, 0.04),
    right: ribbon(-track.width / 2 - 0.65, 1.3, 0.04),
    lineLeft: ribbon(track.width / 2 - 0.25, 0.13, 0.045),
    lineRight: ribbon(-track.width / 2 + 0.25, 0.13, 0.045),
  };
}
export type BuiltTrack = ReturnType<typeof buildTrack>;
export function nearestPoint(built: BuiltTrack, x: number, z: number) {
  let best = Infinity,
    index = 0;
  for (let i = 0; i < built.points.length; i++) {
    const p = built.points[i];
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < best) {
      best = d;
      index = i;
    }
  }
  return {
    index,
    distance: Math.sqrt(best),
    progress: index / built.points.length,
  };
}
