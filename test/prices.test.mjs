// npm test. The reference sums are worked out from content/pricing.json, never written here as rules; the few fixed numbers are Giviko's own examples of 2027-01-02 and only run while the tariff is still that one
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { prices, money } from '../src/prices.mjs'; import { compose } from '../src/say.js';
const J = f => JSON.parse(fs.readFileSync(new URL(`../content/${f}.json`, import.meta.url))), pricing = J('pricing'), programs = J('programs').items, N = pricing.pack_lessons;
const make = (ka, p = pricing) => prices({ ka, pricing: p, programs, players: n => n + (ka ? ' მოთამაშე' : ' players'), wa: m => m });
for (const ka of [true, false]) { const { O, M, mid } = make(ka), { gel, near } = money(ka), lang = ka ? 'ka' : 'en';
  for (const x of pricing.single) for (const w of ['day', 'eve']) test(`${lang} ${x.players} ${w}`, () => {
    const P = x.players, one = O[`single-${P}-${w}`], pack = O[`pack-${P}-${w}`];
    assert.equal(one.n + ' ₾', gel(x[w])); assert.equal(pack.n + ' ₾', gel(x['pack_' + w]));
    assert.equal(pack.b.money.at(-1)[1], gel(x[w] * N - x['pack_' + w])); assert.equal(pack.cells.at(-1)[1], near(x['pack_' + w] / P / N));
    if (P > 1) { assert.equal(one.cells[0][1], near(x[w] / P)); assert.equal(pack.cells[0][1], near(x['pack_' + w] / P)); } else assert.equal(one.cells.length, 0);
    for (const o of [one, pack]) { const t = compose(o.b.m, { days: ['2'] }); assert.ok(t.includes(o.n + ' ₾')); assert.ok(!/undefined|null|NaN|≈/.test(t)); }
  });
  test(`${lang} monthly prices are per person and never divided by the group`, () => M.forEach(m => { const o = O['month-' + mid(m)]; assert.equal(o.n + ' ₾', gel(m.gel)); assert.equal(o.cells[0][1], near(m.gel / m.lessons)); assert.ok(!o.b.money.some(r => r[1] === near(m.gel / m.players))); assert.ok(compose(o.b.m).includes(gel(m.gel))); }));
  test(`${lang} a day that was said is not asked for again`, () => { const m = O['pack-3-eve'].b.m; assert.match(compose(m), ka ? /რომელ დღეებსა/ : /Which days/); assert.doesNotMatch(compose(m, { days: ['2'] }), ka ? /რომელ დღე/ : /Which day/); });
  test(`${lang} children: the size of the group, not how many are enrolled`, () => assert.match(compose(O['month-kids-2'].b.m), ka ? /ჯგუფის ზომა: 2 ბავშვი/ : /Group size: 2 children/));
}
test('a goal is one more line', () => assert.match(compose(make(true).O['single-1-day'].b.m, { goal: 'ბადესთან თამაში' }), /🎯 მინდა ვივარჯიშო: ბადესთან თამაში/));
const q = pricing.single[1], t3 = pricing.single[2];
test("Giviko's examples", { skip: !(q.pack_eve === 1440 && t3.pack_eve === 1760) }, () => { const { O } = make(true), c = k => O[k].b.money.map(r => r[1]);
  assert.equal(O['single-1-day'].n, '130'); assert.equal(O['pack-2-day'].n, '1,280'); assert.equal(O['pack-2-eve'].n, '1,440'); assert.deepEqual(c('pack-2-eve').slice(0, 2), ['720 ₾', '90 ₾']);
  assert.equal(O['pack-3-eve'].n, '1,760'); assert.deepEqual(c('pack-3-eve'), ['≈587 ₾', '≈73 ₾', '160 ₾']); assert.equal(O['single-3-day'].n, '240'); assert.equal(O['month-group-4'].n, '400'); assert.equal(O['month-kids-2'].n, '640'); assert.equal(O['month-kids-4'].n, '320'); });
