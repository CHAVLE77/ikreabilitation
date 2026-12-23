/* ფილიალების რუკების დამხატავი: OpenStreetMap-ის მონაცემებიდან აკეთებს
   public/maps/<id>.svg ფაილებს და ქუჩების წარწერებს (data/branchMaps.js).
   გაშვება: node scripts/branchMaps.mjs [ქეშის საქაღალდე] */
import fs from "node:fs";
import path from "node:path";

const BRANCHES = {
  batumi: [41.6410399, 41.6282323],
  keda: [41.596931, 41.937229],
  khulo: [41.64328, 42.312358],
};
// ფილიალის საკუთარი ქუჩა რუკაზე ყოველთვის უნდა ეწეროს
const OWN_STREET = ["თაყაიშვილის", "მემედ აბაშიძის I "];
const W = 960, H = 640, M_PER_PX = 1.2;
const cache = process.argv[2];

async function load(id, lat, lng) {
  const file = cache && path.join(cache, `${id}.json`);
  if (file && fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8"));
  const dy = 500 / 111320, dx = 750 / (111320 * Math.cos((lat * Math.PI) / 180));
  const box = [lat - dy, lng - dx, lat + dy, lng + dx].join(",");
  const kinds = ["highway", "building", "waterway", "natural", "leisure", "landuse"];
  const query = `[out:json][timeout:40];(${kinds.map((k) => `way[${k}](${box});`).join("")}relation[natural=water](${box}););out geom;`;
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "static-map-build/1.0" },
    body: "data=" + encodeURIComponent(query),
  });
  if (!res.ok) throw new Error(`Overpass: ${res.status}`);
  const data = await res.json();
  if (file) fs.writeFileSync(file, JSON.stringify(data));
  return data;
}

const r1 = (n) => Math.round(n * 10) / 10;
const inView = (pts, m = 20) => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return Math.max(...xs) > -m && Math.min(...xs) < W + m && Math.max(...ys) > -m && Math.min(...ys) < H + m;
};
// მოკლე, ფარდობითი კოორდინატები: ფაილი ორჯერ პატარა გამოდის
const line = (pts, close) => {
  let [x, y] = pts[0].map(r1), d = `M${x} ${y}l`;
  const steps = [];
  for (const p of pts.slice(1, close ? -1 : undefined)) {
    const nx = r1(p[0]), ny = r1(p[1]);
    if (nx === x && ny === y) continue;
    steps.push(`${r1(nx - x)} ${r1(ny - y)}`);
    x = nx; y = ny;
  }
  return steps.length ? (d + steps.join(" ")).replace(/ -/g, "-") + (close ? "z" : "") : "";
};
const contains = (pts, x, y) => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05;
function joinRings(parts) {
  const rings = [];
  parts = parts.map((p) => [...p]);
  while (parts.length) {
    const ring = parts.shift();
    for (let found = true; found && !same(ring[0], ring.at(-1)); ) {
      found = false;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (same(ring.at(-1), p[0])) ring.push(...p.slice(1));
        else if (same(ring.at(-1), p.at(-1))) ring.push(...p.reverse().slice(1));
        else continue;
        parts.splice(i, 1); found = true; break;
      }
    }
    rings.push(ring);
  }
  return rings;
}

const MAIN = ["trunk", "primary", "secondary"], MID = ["tertiary"];
const SMALL = ["residential", "unclassified", "living_street"], TINY = ["service", "track", "pedestrian"];
const WALK = ["footway", "path", "steps", "cycleway"];

function streetLabels(roads) {
  const byName = new Map();
  for (const r of roads) if (r.name && r.rank < 3) byName.set(r.name, [...(byName.get(r.name) ?? []), r]);
  const options = [];
  for (const [name, list] of byName) {
    const rank = Math.min(...list.map((r) => r.rank));
    const need = name.length * (rank ? 7.4 : 8.4) + 10;
    for (const pts of joinRings(list.map((r) => r.pts))) {
      for (let i = 0; i < pts.length - 1; i++) {
        let arc = 0;
        for (let j = i + 1; j < pts.length; j++) {
          arc += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
          const [ax, ay] = pts[i], [bx, by] = pts[j];
          const chord = Math.hypot(bx - ax, by - ay);
          if (chord / arc < 0.992) break;
          if (chord < need) continue;
          // გრძელ სწორ მონაკვეთზე რამდენიმე შესაძლო ადგილი
          for (let t = need / 2; t <= chord - need / 2; t += 24) {
            const x = ax + ((bx - ax) * t) / chord, y = ay + ((by - ay) * t) / chord;
            let a = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
            if (a > 90) a -= 180;
            if (a <= -90) a += 180;
            const own = OWN_STREET.some((n) => name.includes(n));
            const far = Math.hypot(x - W / 2, y - H / 2) - (own ? 2000 : 0);
            if (x < 30 || x > W - 30 || y < 30 || y > H - 30) continue;
            options.push({ name, rank, x, y, a, need, far });
          }
          break;
        }
      }
    }
  }
  options.sort((p, q) => p.far + p.rank * 60 - (q.far + q.rank * 60));
  const dots = (o) => {
    const c = Math.cos((o.a * Math.PI) / 180), s = Math.sin((o.a * Math.PI) / 180), out = [];
    for (let t = -o.need / 2; t <= o.need / 2; t += 9) out.push([o.x + c * t, o.y + s * t]);
    return out;
  };
  const used = [[W / 2, H / 2 - 14, 46]], done = new Set(), picked = [];
  for (const o of options) {
    if (done.has(o.name)) continue;
    const d = dots(o);
    if (d.some(([x, y]) => used.some(([u, v, r]) => Math.hypot(x - u, y - v) < r))) continue;
    used.push(...d.map(([x, y]) => [x, y, 20]));
    done.add(o.name);
    picked.push([o.name, Math.round(o.x), Math.round(o.y), r1(o.a), o.rank ? 0 : 1]);
  }
  return picked;
}

const labels = {};
for (const [id, [lat, lng]] of Object.entries(BRANCHES)) {
  const { elements } = await load(id, lat, lng);
  const k = Math.cos((lat * Math.PI) / 180);
  const xy = (g) => [W / 2 + ((g.lon - lng) * 111320 * k) / M_PER_PX, H / 2 - ((g.lat - lat) * 111320) / M_PER_PX];
  const area = { green: "", water: "", ground: "" };
  const road = ["", "", "", "", ""], roof = ["", "", ""];
  let clinic = "", river = "";
  const roads = [];
  for (const e of elements) {
    const t = e.tags ?? {};
    if (e.type === "relation") {
      const outer = (e.members ?? []).filter((m) => m.role === "outer" && m.geometry).map((m) => m.geometry.map(xy));
      for (const ring of joinRings(outer)) area.water += line(ring, true);
      continue;
    }
    if (!e.geometry || e.geometry.length < 2) continue;
    const pts = e.geometry.map(xy);
    if (!inView(pts)) continue;
    if (t.building) {
      if (contains(pts, W / 2, H / 2)) { clinic = line(pts, true); continue; }
      const lv = parseFloat(t["building:levels"]) || 2;
      roof[lv > 7 ? 2 : lv > 3 ? 1 : 0] += line(pts, true);
    } else if (t.highway) {
      const h = t.highway.replace("_link", "");
      const rank = [MAIN, MID, SMALL, TINY, WALK].findIndex((l) => l.includes(h));
      if (rank < 0) continue;
      road[rank] += line(pts);
      roads.push({ name: t.name, rank, pts });
    } else if (t.waterway) river += line(pts);
    else if (t.natural === "water") area.water += line(pts, true);
    else if (["wood", "scrub", "grassland"].includes(t.natural) || ["park", "garden", "pitch", "playground", "stadium"].includes(t.leisure) || ["grass", "forest", "allotments", "farmland"].includes(t.landuse)) area.green += line(pts, true);
  }
  labels[id] = streetLabels(roads);

  // შენობის კედელი: ერთი და იგივე ფორმა, ნაბიჯ-ნაბიჯ აწეული
  const block = (d, n, h, wall, top) => {
    if (!d) return "";
    let s = `<defs><path id="b${n}" d="${d}"/></defs><g fill="${wall}">`;
    for (let y = 0; y < h; y += 1.5) s += `<use href="#b${n}" y="${-y}"/>`;
    return s + `</g><use href="#b${n}" y="${-h}" fill="${top}" stroke="#5c80ba" stroke-width=".5"/>`;
  };
  const stroke = (d, c, w) => (d ? `<path d="${d}" stroke="${c}" stroke-width="${w}"/>` : "");
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
    `<rect width="${W}" height="${H}" fill="#1a3664"/>` +
    `<path d="${area.green}" fill="#1d4a5c"/><path d="${area.water}" fill="#2a6fb0"/>` +
    `<g fill="none" stroke-linecap="round" stroke-linejoin="round">` +
    stroke(river, "#2a6fb0", 5) + stroke(road[4], "#29497c", 1.5) + stroke(road[3], "#2c4e85", 4) +
    stroke(road[2], "#122950", 11) + stroke(road[1], "#122950", 14) + stroke(road[0], "#122950", 18) +
    stroke(road[2], "#3c609b", 8.5) + stroke(road[1], "#4a70ae", 11.5) + stroke(road[0], "#5d85c6", 15) +
    `</g>` +
    block(roof[0], 0, 4.5, "#10244a", "#2c4c80") + block(roof[1], 1, 9, "#10244a", "#34578f") + block(roof[2], 2, 16.5, "#10244a", "#3d64a1") +
    block(clinic, 3, 7.5, "#8a5a0c", "#f5a623") +
    `</svg>`;
  fs.writeFileSync(`public/maps/${id}.svg`, svg);
  console.log(id, Math.round(svg.length / 1024) + "KB", "clinic:" + !!clinic, labels[id].map((l) => l[0]).join("; "));
}
fs.writeFileSync(
  "data/branchMaps.js",
  "// ავტომატურად იქმნება: node scripts/branchMaps.mjs\n// [ქუჩა, x, y, დახრა, მთავარი]\nexport const MAP_W = " + W + ";\nexport const MAP_H = " + H + ";\nexport const STREETS = " + JSON.stringify(labels).replace(/\],\[/g, "],\n  [") + ";\n",
);
