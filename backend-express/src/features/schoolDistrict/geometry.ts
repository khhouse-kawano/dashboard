/**
 * v2.2.374 学校区：形（多角形）の計算。DB の school_district.shape の形と、点が中にあるか・境目までの距離・形の簡略化。
 *
 * ─────────────────────────────────────────────
 * ⚠️ shape の形（JSON）：多角形の配列 → 輪の配列 → [経度, 緯度, 経度, 緯度, …]（平らな配列。小数5桁＝約1m）。
 *   1つ目の輪が外周、2つ目からが穴（国土数値情報の GeoJSON と同じ順）。⚠️ 中にあるかは偶奇で数える（輪の向きは見ない）。
 * ⚠️ 距離は「その点の緯度での平面の近似」（メートル）。数百メートルの判定にだけ使う（遠い距離には使わない）。
 * ⚠️ 簡略化（Douglas-Peucker）は取り込みのとき（cli/importSchoolDistrict.ts）だけ。元のデータの位置の誤差（標準偏差 25m）より小さい幅で間引く。
 * ─────────────────────────────────────────────
 */

/** 1つの多角形（輪の配列。輪は [経度, 緯度, …] の平らな配列） */
export type Rings = Float64Array[];

const M_PER_DEG_LAT = 110_940;
const mPerDegLng = (lat: number): number => 111_320 * Math.cos((lat * Math.PI) / 180);

/** 点が輪の中か（偶奇。x＝経度・y＝緯度） */
const inRing = (ring: Float64Array, x: number, y: number): boolean => {
  let inside = false;
  const n = ring.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = ring[i * 2];
    const yi = ring[i * 2 + 1];
    const xj = ring[j * 2];
    const yj = ring[j * 2 + 1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

/** 点（緯度・経度）が多角形の中か。穴の中は外 */
export const inPolygon = (rings: Rings, lat: number, lng: number): boolean => {
  let inside = false;
  for (const ring of rings) if (inRing(ring, lng, lat)) inside = !inside;
  return inside;
};

/** 点から多角形の線（外周と穴）までのいちばん近い距離（メートル。中かどうかは見ない） */
export const distanceToEdge = (rings: Rings, lat: number, lng: number): number => {
  const kx = mPerDegLng(lat);
  const ky = M_PER_DEG_LAT;
  let best = Infinity;
  for (const ring of rings) {
    const n = ring.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const ax = (ring[i * 2] - lng) * kx;
      const ay = (ring[i * 2 + 1] - lat) * ky;
      const bx = (ring[j * 2] - lng) * kx;
      const by = (ring[j * 2 + 1] - lat) * ky;
      const dx = bx - ax;
      const dy = by - ay;
      const len = dx * dx + dy * dy;
      const t = len === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len));
      const d = Math.hypot(ax + t * dx, ay + t * dy);
      if (d < best) best = d;
    }
  }
  return best;
};

/** 点から多角形までの距離（メートル。中なら 0） */
export const distanceToPolygon = (rings: Rings, lat: number, lng: number): number =>
  inPolygon(rings, lat, lng) ? 0 : distanceToEdge(rings, lat, lng);

/** 半径（メートル）を緯度・経度の幅（度）に（範囲の絞り込み用） */
export const metersToDegrees = (meters: number, lat: number): { dLat: number; dLng: number } => ({
  dLat: meters / M_PER_DEG_LAT,
  dLng: meters / mPerDegLng(lat),
});

/**
 * 輪を間引く（Douglas-Peucker）。tolerance は度。⚠️ 輪の始点と終点は残す。4点未満になるなら元のまま。
 * @param ring [[経度, 緯度], …]
 */
export const simplifyRing = (ring: number[][], tolerance: number): number[][] => {
  if (ring.length <= 4) return ring;
  const keep = new Uint8Array(ring.length);
  keep[0] = 1;
  keep[ring.length - 1] = 1;
  const stack: Array<[number, number]> = [[0, ring.length - 1]];
  while (stack.length > 0) {
    const [a, b] = stack.pop()!;
    const [x1, y1] = ring[a];
    const [x2, y2] = ring[b];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = dx * dx + dy * dy;
    let maxD = 0;
    let maxI = -1;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = ring[i];
      const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len));
      const d = Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
      if (d > maxD) { maxD = d; maxI = i; }
    }
    if (maxD > tolerance && maxI > 0) {
      keep[maxI] = 1;
      stack.push([a, maxI], [maxI, b]);
    }
  }
  const out = ring.filter((_, i) => keep[i] === 1);
  return out.length >= 4 ? out : ring;
};

/** DB の shape（JSON の文字列）を読む。読めない形は空 */
export const parseShape = (json: string): Rings[] => {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((poly): poly is unknown[] => Array.isArray(poly))
    .map((poly) => poly
      .filter((ring): ring is number[] => Array.isArray(ring) && ring.length >= 8 && ring.every((v) => typeof v === 'number'))
      .map((ring) => Float64Array.from(ring)))
    .filter((rings) => rings.length > 0);
};
