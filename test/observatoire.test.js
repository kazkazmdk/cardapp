import test from "node:test";
import assert from "node:assert/strict";
import atlas from "../server/content/observatoire.json" with { type: "json" };
import {
  density,
  peers,
  observatoryCsv,
  url,
  comparison,
} from "../server/observatoire.js";

const { depts, cities, national } = atlas;
const sum = (arr) => arr.reduce((s, x) => s + x, 0);
test("Les 100 agrégats départementaux reconstituent les totaux des trois séries", () => {
  assert.equal(depts.length, 100);
  assert.equal(sum(depts.map((x) => x.pop)), 68094280);
  assert.equal(national.pop, 68094280);
  assert.equal(national.count, 34858);
  assert.equal(national.unmatched, 454);
  assert.equal(national.unmatched, sum(depts.map((x) => x.unmatched)));
  assert.deepEqual(national.bpe, [94998, 85564, 17261, 8524, 50161, 9579]);
  assert.equal(sum(national.stats.map((x) => x[0])), 651550);
  assert.equal(sum(national.stats.map((x) => x[1])), 274295);
  for (const [i, count] of national.bpe.entries())
    assert.equal(sum(depts.map((x) => x.bpe[i])), count);
  for (const [i, sector] of national.stats.entries()) {
    for (const [j, total] of sector.entries())
      assert.equal(sum(depts.map((x) => x.stats[i][j])), total);
  }
  for (const d of depts) {
    assert.equal(d.leaders.length, 5);
    assert.ok(d.covered <= d.count);
    assert.ok(
      sum(d.leaders.map((l) => l.value)) <= sum(d.stats.map((s) => s[0])),
    );
  }
});
test("Codes, arrondissements, effectifs et repères démographiques restent cohérents", () => {
  assert.equal(cities.length, 290);
  assert.equal(new Set(cities.map((x) => x.dep)).size, 100);
  assert.equal(new Set([...cities, ...depts].map(url)).size, 390);
  const paris = cities.find((x) => x.code === "75056");
  assert.equal(paris.pop, 2103778);
  assert.deepEqual(paris.stats, depts.find((x) => x.code === "75").stats);
  assert.equal(depts.find((x) => x.code === "75").count, 20);
  for (const r of cities) {
    const dep = depts.find((d) => d.code === r.dep);
    assert.ok(r.pop > 0 && r.pop <= dep.pop);
    const p = peers(r);
    assert.equal(new Set(p.map((x) => x.code)).size, 10);
    assert.ok(!p.includes(r));
    const other = cities.filter((o) => o !== r && !p.includes(o));
    assert.ok(
      Math.max(...p.map((o) => Math.abs(o.pop - r.pop))) <=
        Math.min(...other.map((o) => Math.abs(o.pop - r.pop))),
    );
    for (const [i, [total, em, recent]] of r.stats.entries()) {
      assert.ok(
        Number.isInteger(total) && total >= 0 && total <= dep.stats[i][0],
      );
      assert.ok(em >= 0 && em <= total && recent >= 0 && recent <= total);
    }
  }
  assert.equal(
    density(cities.find((x) => x.code === "31555")).toFixed(1),
    "110.3",
  );
});
test("Comparateur et export ne dépendent que des agrégats ouverts", () => {
  const html = comparison({ gauche: "31555", droite: "06088" });
  assert.match(html, /Toulouse \(31\) <em>et<\/em> Nice \(06\)/);
  assert.match(
    comparison({ gauche: "06088", droite: "06088" }),
    /villes différentes/,
  );
  const file = observatoryCsv().trim().split(/\r\n/);
  assert.equal(file.length, 392);
  assert.ok(file.every((row) => row.split(";").length === 33));
  assert.equal(file.filter((row) => row.startsWith('"commune"')).length, 290);
  assert.equal(
    file.filter((row) => row.startsWith('"departement"')).length,
    100,
  );
  assert.ok(!/siret|adresse|email|telephone/i.test(file[0]));
});
