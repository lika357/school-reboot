import assert from 'node:assert/strict';
import { assess, base, calculate, challenge, runExperiment } from '../public/mirror-lesson.js';
import { schools, tones } from '../public/mirror-content.js';
import worker from '../dist/server/index.js';

assert.deepEqual(calculate(base), { acceleration: 3, distance: 6 });
assert.deepEqual(runExperiment('mass', 'same').second, { acceleration: 1.5, distance: 3 });
assert.equal(runExperiment('mass', 'slower').matches, true);
assert.equal(runExperiment('mass', 'unsure').matches, null);
assert.equal(runExperiment('force', 'faster').separatesClaims, false);
assert.equal(runExperiment('force', 'faster').second.distance, 8);
assert.throws(() => runExperiment('toString', 'same'), RangeError);
assert.throws(() => calculate({ mass: 0, force: 12 }), RangeError);
assert.equal(assess(challenge(0), { force: '10', acceleration: '2,0', direction: 'right' }).passed, true);
assert.equal(assess(challenge(1), { force: '12', acceleration: '3', direction: 'left' }).passed, true);
assert.equal(assess(challenge(1), { force: '12', acceleration: '3', direction: 'right' }).passed, false);
assert.equal(assess(challenge(1), { force: '12 N', acceleration: '3', direction: 'left' }).passed, false);
assert.equal(Object.keys(schools).length, 4);
assert.equal(Object.keys(tones).length, 6);

for (const path of ['/mirror', '/mirror/', '/mirror.css', '/mirror.js', '/mirror-walk.js',
  ...Object.keys(schools).map(id => `/assets/mirror-${id}.webp`), ...Object.values(schools).map(s => s.portrait)]) {
  const res = await worker.fetch(new Request('https://school.test' + path), {});
  assert.equal(res.status, 200, path);
  assert.ok((await res.arrayBuffer()).byteLength > 30, path);
}
const home = await worker.fetch(new Request('https://school.test/'), {});
assert.equal(home.status, 200);
assert.match(await home.text(), /href="\/mirror"/);
console.log('OK: MIRROR routes, portraits, models of motion, valid and invalid answers, four schools and six tones');
