import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { COURSE_BY_ID, COURSE_UNITS, isPlainChunk, lineVoice } from '../src/data/mastery/course.js';
import { PLACEMENT } from '../src/data/mastery/placement.js';
import { STAGES, UNIT_INDEX } from '../src/data/mastery/stages.js';
import {
  compareText, emptyMastery, exportProgress, isUnitDone, masteryOverview, readBackup, reviewWriting, SKILL_ORDER, todayPlan, updateMastery, words,
} from '../src/services/masteryEngine.js';

const texts = new Map();
const add = (vi, voice) => { if (vi && !texts.has(vi)) texts.set(vi, voice); };
for (const unit of COURSE_UNITS) {
  unit.lines.forEach(line => add(line.vi, lineVoice(unit, line)));
  add(unit.write.model, unit.voice === 'm' || unit.voice === 'e' ? 'm' : 'f');
  unit.chunks.filter(isPlainChunk).forEach(chunk => add(chunk.vi, 'f'));
}
PLACEMENT.forEach((item, index) => add(item.vi, index % 4 ? 'm' : 'f'));
if (process.argv.includes('--texts')) {
  process.stdout.write(JSON.stringify([...texts]));
  process.exit(0);
}

const problems = [];
const check = (ok, message) => { if (!ok) problems.push(message); };
const han = /\p{Script=Han}/u;
check(COURSE_UNITS.length === 28 && STAGES.length === 7, 'seven stages with four units each');
assert.deepEqual(COURSE_UNITS.map(unit => unit.id), UNIT_INDEX.map(unit => unit.id), 'metadata and lessons agree');
for (const unit of COURSE_UNITS) {
  const at = unit.id;
  check(unit.lines.length >= 5, `${at}: text too short`);
  check(unit.lines.filter(line => line.dictate).length >= 3, `${at}: needs three dictation lines`);
  check(unit.lines.every(line => line.zh && han.test(line.zh) && !han.test(line.vi)), `${at}: line translation`);
  check(['d', 'e'].includes(unit.voice) === unit.lines.every(line => line.speaker), `${at}: speakers and voice`);
  check(unit.chunks.length >= 4 && unit.chunks.every(chunk => chunk.vi && chunk.zh), `${at}: chunks`);
  check(unit.chunks.filter(isPlainChunk).length >= 2, `${at}: reviewable chunks`);
  check(unit.focus.title && unit.focus.points.length >= 3, `${at}: focus`);
  check(unit.questions.length >= 2, `${at}: questions`);
  for (const item of unit.questions) check(item.why && new Set(item.options).size === 3 && item.options.includes(item.answer), `${at}: ${item.prompt}`);
  check(unit.speak?.cues.length >= 3, `${at}: speaking`);
  check(unit.fixes.length === 2 && unit.fixes.every(fix => fix.why && fix.wrong !== fix.right && !/[(（]/u.test(fix.right)), `${at}: corrections`);
  const own = reviewWriting(unit, unit.write.model);
  check(own.enough && own.accented, `${at}: model has ${own.count} words, needs ${unit.write.minWords}`);
  own.checks.filter(item => !item.ok).forEach(item => check(false, `${at}: model misses “${item.label}”`));
  check(own.hints.length === 0, `${at}: model triggers ${own.hints}`);
  check(own.copied && !own.passed, `${at}: copying the model must not pass`);
  for (const line of unit.lines) check(line.vi === line.vi.normalize('NFC'), `${at}: NFC`);
}
for (const stage of STAGES) check(PLACEMENT.filter(item => item.stage === stage.id).length === 2, `${stage.id}: placement`);
check(STAGES.every((stage, index) => !index || stage.hours > STAGES[index - 1].hours), 'hours are cumulative');
assert.deepEqual(problems, []);

const kinds = (a, b) => compareText(a, b).tokens.map(token => token.kind);
assert.deepEqual(kinds('Em khỏe.', 'em khoẻ'), ['ok', 'ok'], 'both tone placements are accepted');
assert.deepEqual(kinds('cảm ơn anh', 'cám on'), ['tone', 'mark', 'missing']);
assert.deepEqual(kinds('Tôi ăn phở', 'Tôi rất ăn phở'), ['ok', 'extra', 'ok', 'ok']);
assert.equal(compareText('Tôi ăn phở', '').score, 0);
assert.deepEqual(words('từ 1.200 lên'), ['từ', '1200', 'lên']);
assert(reviewWriting(COURSE_BY_ID['a1-day'], 'Tôi là rất vui.').hints.length, 'common transfer error is flagged');
assert(!reviewWriting(COURSE_BY_ID['a1-day'], 'toi day luc bay gio').accented);

const now = Date.UTC(2027, 0, 5);
const day = 86400000;
let state = emptyMastery();
assert.equal(masteryOverview(state, now).unit.id, 'p0-tones');
for (const skill of SKILL_ORDER) state = updateMastery(state, { type: 'skill', unit: 'p0-tones', skill, score: 1, passed: true }, now);
assert(isUnitDone(state.units['p0-tones']));
assert.equal(masteryOverview(state, now).unit.id, 'p0-vowels');
assert.equal(updateMastery(state, { type: 'review', unit: 'p0-tones', score: 1 }, now), state, 'early review keeps the date');
assert.equal(todayPlan(state, now + day)[0].kind, 'review');
state = updateMastery(state, { type: 'review', unit: 'p0-tones', score: 1 }, now + day);
assert.equal(state.units['p0-tones'].due, now + 4 * day);
state = updateMastery(state, { type: 'review', unit: 'p0-tones', score: 0.2 }, now + 4 * day);
assert.equal(state.units['p0-tones'].due, now + 5 * day, 'a miss returns to one day');
state = updateMastery(state, { type: 'skill', unit: 'p0-vowels', skill: 'read', score: 0.3, passed: false }, now);
assert.equal(state.units['p0-vowels'].skills.read.passed, false);
state = updateMastery(state, { type: 'start', stage: 'b1' }, now);
assert.equal(masteryOverview(state, now).unit.id, 'b1-pho');
assert.equal(updateMastery(state, { type: 'skill', unit: 'nope', skill: 'read' }), state);
for (const minutes of [15, 30, 60, 120]) {
  const plan = todayPlan(updateMastery(state, { type: 'minutes', value: minutes }), now);
  assert(plan.some(item => item.kind === 'unit') && plan.some(item => item.kind === 'support'));
  const total = plan.reduce((sum, item) => sum + item.minutes, 0);
  assert(Math.abs(total - minutes) <= 15, `${minutes}-minute plan adds up to ${total}`);
}
const store = new Map([['viet_a', '1'], ['other', 'x']]);
const backup = exportProgress({ length: 2, key: index => [...store.keys()][index], getItem: key => store.get(key) });
assert.deepEqual(readBackup(backup), [['viet_a', '1']]);
assert.throws(() => readBackup('{"entries":{}}'));

const { readAppRoute, appRouteHash } = await import('../src/config/navigation.js');
assert.deepEqual(readAppRoute('#/mastery?unit=b1-pho&view=read'), { tab: 'mastery', unit: 'b1-pho', view: 'read' });
assert.equal(readAppRoute('#/mastery?unit=zzz').unit, undefined);
assert.equal(appRouteHash('mastery', { unit: 'b1-pho', view: 'read' }), '#/mastery?unit=b1-pho&view=read');
assert.equal(appRouteHash('mastery'), '#/mastery');

const audio = JSON.parse(readFileSync(new URL('../src/data/mastery/audio.json', import.meta.url), 'utf8'));
for (const text of texts.keys()) {
  const file = audio[text] && new URL(`../public/audio/${audio[text]}`, import.meta.url);
  assert(file && existsSync(file) && statSync(file).size > 1000, `missing audio: ${text}`);
}
const count = kind => COURSE_UNITS.reduce((sum, unit) => sum + unit[kind].length, 0);
console.log(`mastery ok · 28 units · ${count('lines')} lines · ${count('chunks')} chunks · ${count('questions')} questions · ${texts.size} clips`);
