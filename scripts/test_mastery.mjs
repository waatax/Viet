import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { COURSE_BY_ID, COURSE_UNITS, isPlainChunk, lineVoice } from '../src/data/mastery/course.js';
import {
  ACCENT_TRACKS, EXAM_BENCHMARKS, HANVIET_FALSE_FRIENDS, STAGE_MATERIALS, TAIWAN_PLAYBOOK, TOOLKIT_GROUPS,
} from '../src/data/mastery/materials.js';
import { PLACEMENT } from '../src/data/mastery/placement.js';
import { STAGES, UNIT_INDEX } from '../src/data/mastery/stages.js';
import {
  buildStudyRoadmap, compareText, DAILY_MINUTES, emptyMastery, errorProfile, exportProgress,
  exportRoadmapMarkdown, isUnitDone, LINTS, masteryOverview, readBackup, reviewWriting,
  SKILL_ORDER, skillProgress, speakingFeedbackPrompt, summarizeDiff, todayPlan, updateMastery, words,
} from '../src/services/masteryEngine.js';
import { applyTelexInput, applyToneToEnd, applyToneToWord } from '../src/utils/vietTelex.js';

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

// Verify curated materials catalog, Taiwan playbook, false friends, toolkit, and exam benchmarks
const { MODULE_IDS, SPECIAL_TABS, readAppRoute, appRouteHash } = await import('../src/config/navigation.js');
const validTabs = new Set([...MODULE_IDS, ...SPECIAL_TABS]);
const SIMPLIFIED = /[们这个说话时间么过还没对为发会东车门开关见马鱼鸡买卖钱银饭馆汤点请谢问题号码电话机宾饮药医价贵乐欢听读写习网络视频软质报单账户员签证]/;
const MAINLAND = ['視頻', '質量', '信息', '軟件', '出租車', '網絡', '默認', '增值稅', '稅號', '服務員', '地鐵', '屏幕', '短信', '摩托車', '登機牌', '托運', '塑料', '渠道', '鼠標', '播客'];

assert.equal(ACCENT_TRACKS.length, 3);
assert.equal(TAIWAN_PLAYBOOK.length, 5);
assert.equal(HANVIET_FALSE_FRIENDS.length, 16);
assert.equal(TOOLKIT_GROUPS.length, 4);
assert.equal(EXAM_BENCHMARKS.length, 7);

for (const stage of STAGES) {
  const mat = STAGE_MATERIALS[stage.id];
  assert.ok(mat, `materials missing for ${stage.id}`);
  const ratioSum = SKILL_ORDER.reduce((sum, skill) => sum + mat.ratio[skill], 0);
  assert.equal(ratioSum, 100, `${stage.id}: 4-skill ratio must sum to 100`);
  assert.ok(mat.sitePrescriptions.length >= 4, `${stage.id}: at least 4 site prescriptions`);
  for (const item of mat.sitePrescriptions) {
    assert.ok(validTabs.has(item.tab), `${stage.id}: invalid tab ${item.tab}`);
    assert.ok(SKILL_ORDER.includes(item.skill), `${stage.id}: invalid skill ${item.skill}`);
  }
  assert.ok(mat.externalResources.length >= 4, `${stage.id}: at least 4 external resources`);
  for (const item of mat.externalResources) {
    assert.match(item.url, /^https:\/\//, `${stage.id}: https URL required for ${item.title}`);
    assert.ok(SKILL_ORDER.includes(item.skill), `${stage.id}: invalid ext skill ${item.skill}`);
  }
  assert.equal(mat.speakRubric.length, 4, `${stage.id}: 4 stage-specific speaking rubrics`);
  assert.ok(mat.pitfalls.length >= 3, `${stage.id}: pitfalls`);
}

const materialsBlob = JSON.stringify({ ACCENT_TRACKS, STAGE_MATERIALS, HANVIET_FALSE_FRIENDS, TAIWAN_PLAYBOOK, TOOLKIT_GROUPS, EXAM_BENCHMARKS });
assert.equal(materialsBlob.match(SIMPLIFIED), null, 'materials must use Traditional Chinese');
for (const term of MAINLAND) assert.ok(!materialsBlob.includes(term), `materials should avoid mainland term: ${term}`);

// Built-in Vietnamese Telex engine checks
const typeTelex = seq => [...seq].reduce((acc, ch) => applyTelexInput(acc, acc + ch), '');
assert.equal(typeTelex('Tieengs Vieetj'), 'Tiếng Việt');
assert.equal(typeTelex('nguwowif'), 'người');
assert.equal(typeTelex('nguowif'), 'người');
assert.equal(typeTelex('ddi'), 'đi');
assert.equal(typeTelex('duowcj'), 'được'.replace('đ', 'd'));
assert.equal(typeTelex('dduowcj'), 'được');
assert.equal(typeTelex('khoer'), 'khỏe');
assert.equal(typeTelex('quas'), 'quá');
assert.equal(typeTelex('giaf'), 'già');
assert.equal(typeTelex('tiengse'), 'tiếng');
assert.equal(typeTelex('camr own'), 'cảm ơn');
assert.equal(typeTelex('mass'), 'mas', 'double tone key escapes');
assert.equal(applyToneToWord('ba', 's'), 'bá');
assert.equal(applyToneToWord('bá', 'z'), 'ba');
assert.equal(applyToneToEnd('Chào an', 'f'), 'Chào àn');
assert.equal(applyToneToEnd('Cảm ơn', 'z'), 'Cảm ơn');

// Diff, transfer lints, state, diagnostics, and roadmap planner checks
const kinds = (a, b) => compareText(a, b).tokens.map(token => token.kind);
assert.deepEqual(kinds('Em khỏe.', 'em khoẻ'), ['ok', 'ok'], 'both tone placements are accepted');
assert.deepEqual(kinds('cảm ơn anh', 'cám on'), ['tone', 'mark', 'missing']);
assert.deepEqual(kinds('Tôi ăn phở', 'Tôi rất ăn phở'), ['ok', 'extra', 'ok', 'ok']);
assert.equal(compareText('Tôi ăn phở', '').score, 0);
assert.deepEqual(words('từ 1.200 lên'), ['từ', '1200', 'lên']);
assert.ok(LINTS.length >= 18, 'expanded Taiwan Mandarin transfer lints');
assert(reviewWriting(COURSE_BY_ID['a1-day'], 'Tôi là rất vui.').hints.length, 'common transfer error is flagged');
assert(reviewWriting(COURSE_BY_ID['c1-register'], 'Chỗ này rất phương tiện.').hints.some(h => h.includes('假朋友')));
assert(reviewWriting(COURSE_BY_ID['a1-day'], 'Hôm nay buổi sáng tôi ngồi xe máy.').hints.length >= 2);
assert(!reviewWriting(COURSE_BY_ID['a1-day'], 'toi day luc bay gio').accented);
assert.ok(speakingFeedbackPrompt(COURSE_BY_ID['b2-negotiation']).includes('B2'));

const diffStat = summarizeDiff([compareText('cảm ơn anh', 'cám on'), compareText('Tôi ăn phở', 'Tôi rất ăn phở')]);
assert.equal(diffStat.tone, 1);
assert.equal(diffStat.mark, 1);
assert.equal(diffStat.missing, 1);
assert.equal(diffStat.extra, 1);
assert.equal(diffStat.totalErrors, 4);

const now = Date.UTC(2027, 0, 5);
const day = 86400000;
let state = emptyMastery();
assert.equal(masteryOverview(state, now).unit.id, 'p0-tones');
state = updateMastery(state, { type: 'accent', value: 'south' }, now);
assert.equal(state.accentTrack, 'south');
state = updateMastery(state, { type: 'skill', unit: 'p0-tones', skill: 'listen', score: 0.9, passed: true, errors: { tone: 3, mark: 1 } }, now);
assert.equal(errorProfile(state).topKind, 'tone');
assert.equal(errorProfile(state).drillTab, 'tonegame');
state = updateMastery(state, { type: 'resetErrors' }, now);
assert.equal(errorProfile(state).total, 0);

for (const skill of SKILL_ORDER) state = updateMastery(state, { type: 'skill', unit: 'p0-tones', skill, score: 1, passed: true }, now);
assert(isUnitDone(state.units['p0-tones']));
assert.equal(skillProgress(state).totalStepsDone, 4);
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
for (const minutes of DAILY_MINUTES) {
  const plan = todayPlan(updateMastery(state, { type: 'minutes', value: minutes }), now);
  assert(plan.some(item => item.kind === 'unit') && plan.some(item => item.kind === 'support'));
  const total = plan.reduce((sum, item) => sum + item.minutes, 0);
  assert(Math.abs(total - minutes) <= 20, `${minutes}-minute plan adds up to ${total}`);
}

const roadmap = buildStudyRoadmap({ currentStage: 'p0', targetStage: 'c2', dailyMinutes: 60, accentTrack: 'both' });
assert.equal(roadmap.weekly.length, 7);
assert.ok(roadmap.zhAdjustedHours < roadmap.standardHours);
const md = exportRoadmapMarkdown(roadmap);
assert.ok(md.includes('週一') && md.includes('週日') && md.includes('https://'));

const store = new Map([['viet_a', '1'], ['other', 'x']]);
const backup = exportProgress({ length: 2, key: index => [...store.keys()][index], getItem: key => store.get(key) });
assert.deepEqual(readBackup(backup), [['viet_a', '1']]);
assert.throws(() => readBackup('{"entries":{}}'));

assert.deepEqual(readAppRoute('#/mastery?unit=b1-pho&view=read'), { tab: 'mastery', unit: 'b1-pho', view: 'read' });
assert.deepEqual(readAppRoute('#/mastery?view=materials'), { tab: 'mastery', unit: undefined, view: 'materials' });
assert.deepEqual(readAppRoute('#/mastery?view=playbook'), { tab: 'mastery', unit: undefined, view: 'playbook' });
assert.deepEqual(readAppRoute('#/mastery?view=planner'), { tab: 'mastery', unit: undefined, view: 'planner' });
assert.equal(readAppRoute('#/mastery?unit=zzz').unit, undefined);
assert.equal(appRouteHash('mastery', { unit: 'b1-pho', view: 'read' }), '#/mastery?unit=b1-pho&view=read');
assert.equal(appRouteHash('mastery', { view: 'materials' }), '#/mastery?view=materials');
assert.equal(appRouteHash('mastery'), '#/mastery');

const audio = JSON.parse(readFileSync(new URL('../src/data/mastery/audio.json', import.meta.url), 'utf8'));
for (const text of texts.keys()) {
  const file = audio[text] && new URL(`../public/audio/${audio[text]}`, import.meta.url);
  assert(file && existsSync(file) && statSync(file).size > 1000, `missing audio: ${text}`);
}

// UI render & interaction smoke test for MasteryStudio across all views
mkdirSync('scripts/cache', { recursive: true });
const outBundle = path.resolve('scripts/cache/mastery-ui-test.mjs');
await build({
  stdin: {
    contents: `export { default as MasteryStudio } from './src/components/MasteryStudio.jsx'; export { searchSite } from './src/services/siteSearch.js';`,
    resolveDir: process.cwd(),
  },
  outfile: outBundle,
  platform: 'node',
  format: 'esm',
  bundle: true,
  packages: 'external',
  loader: { '.css': 'empty' },
  define: { 'import.meta.env.BASE_URL': '"/Viet/"' },
  logLevel: 'error',
});
const { MasteryStudio, searchSite } = await import(pathToFileURL(outBundle).href);
assert.ok(searchSite('學習資料方案').some(hit => hit.destination?.view === 'materials'));
assert.ok(searchSite('漢越假朋友').some(hit => hit.destination?.view === 'playbook'));
assert.ok(searchSite('週課表').some(hit => hit.destination?.view === 'planner'));

const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), get length() { return mem.size; }, key: i => [...mem.keys()][i] };
globalThis.window = { scrollTo() {}, addEventListener() {}, removeEventListener() {} };
globalThis.requestAnimationFrame = cb => { cb(); return 0; };

let tree;
const mount = props => act(() => {
  tree = TestRenderer.create(React.createElement(MasteryStudio, { accent: 'north', onNavigate() {}, onOpen() {}, ...props }));
});
for (const view of [undefined, 'materials', 'playbook', 'planner', 'placement']) {
  mount({ view });
  const text = JSON.stringify(tree.toJSON());
  assert.ok(!text.includes('undefined') && !text.includes('NaN'), `clean render for view=${view}`);
  act(() => tree.unmount());
}
for (const view of ['listen', 'read', 'speak', 'write']) {
  mount({ unitId: 'b1-pho', view });
  const text = JSON.stringify(tree.toJSON());
  assert.ok(text.includes('一碗河粉的記憶') && !text.includes('undefined'), `clean unit render for ${view}`);
  act(() => tree.unmount());
}
delete globalThis.window;
delete globalThis.localStorage;
delete globalThis.requestAnimationFrame;

const count = kind => COURSE_UNITS.reduce((sum, unit) => sum + unit[kind].length, 0);
console.log(`mastery ok · 28 units · ${count('lines')} lines · ${count('chunks')} chunks · ${count('questions')} questions · ${texts.size} clips · 7-stage materials + Telex + roadmap planner + UI verified`);
