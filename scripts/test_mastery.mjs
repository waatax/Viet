import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { COURSE_BY_ID, COURSE_UNITS, isPlainChunk, lineVoice } from '../src/data/mastery/course.js';
import { ALL_MATERIALS_CATALOG, MATERIAL_BY_ID } from '../src/data/completeLearningCatalog.js';
import {
  ACCENT_TRACKS, DISCOURSE_PARTICLE_QUIZ, DISCOURSE_PARTICLES, EXAM_BENCHMARKS, HANVIET_FALSE_FRIENDS,
  NORTH_SOUTH_ESSENTIALS, STAGE_MATERIALS, TAIWAN_PLAYBOOK, TOOLKIT_GROUPS,
} from '../src/data/mastery/materials.js';
import { PLACEMENT } from '../src/data/mastery/placement.js';
import { STAGES, UNIT_INDEX, UNIT_META } from '../src/data/mastery/stages.js';
import {
  buildPlacementReport, buildStudyRoadmap, compareText, DAILY_MINUTES, emptyMastery, errorProfile,
  exportProgress, exportRoadmapMarkdown, isUnitDone, LINTS, masteryOverview, readBackup,
  reviewWriting, SKILL_ORDER, skillProgress, speakingFeedbackPrompt, summarizeDiff, todayPlan,
  updateMastery, words,
} from '../src/services/masteryEngine.js';
import { collectSiteLearningState, markModuleStudied } from '../src/services/unifiedLearningHub.js';
import {
  applyTelexIfEnabled, applyTelexInput, applyToneToEnd, applyToneToWord, isTelexEnabled, setTelexEnabled, subscribeTelex,
} from '../src/utils/vietTelex.js';

const texts = new Map();
const add = (vi, voice) => { if (vi && !texts.has(vi)) texts.set(vi, voice); };
for (const unit of COURSE_UNITS) {
  unit.lines.forEach(line => add(line.vi, lineVoice(unit, line)));
  add(unit.write.model, unit.voice === 'm' || unit.voice === 'e' ? 'm' : 'f');
  unit.chunks.filter(isPlainChunk).forEach(chunk => add(chunk.vi, 'f'));
}
PLACEMENT.forEach((item, index) => add(item.vi, index % 4 ? 'm' : 'f'));
DISCOURSE_PARTICLES.forEach((item, index) => add(item.exampleVi, index % 2 ? 'm' : 'f'));
if (process.argv.includes('--texts')) {
  process.stdout.write(JSON.stringify([...texts]));
  process.exit(0);
}

const problems = [];
const check = (ok, message) => { if (!ok) problems.push(message); };
const han = /\p{Script=Han}/u;
check(COURSE_UNITS.length === 42 && STAGES.length === 7, 'seven stages with six units each');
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
  check(unit.questions.length >= 3, `${at}: every unit has at least 3 questions`);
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
for (const stage of STAGES) {
  check(stage.units.length === 6, `${stage.id}: six units`);
  check(stage.exit.length === 6, `${stage.id}: six exit tasks`);
  check(stage.support.length >= 5, `${stage.id}: five support modules`);
  const stagePlacement = PLACEMENT.filter(item => item.stage === stage.id);
  check(stagePlacement.length === 4, `${stage.id}: four placement items`);
  check(new Set(stagePlacement.map(item => item.kind)).size === 4, `${stage.id}: listen + read + usage + pragmatics placement axes`);
}
check(STAGES.every((stage, index) => !index || stage.hours > STAGES[index - 1].hours), 'hours are cumulative');
assert.deepEqual(problems, []);

// Verify >= +10% content growth against v2.36.0 baseline across all core mastery teaching dimensions
const count = kind => COURSE_UNITS.reduce((sum, unit) => sum + unit[kind].length, 0);
const growthChecks = [
  ['主線單元', 35, COURSE_UNITS.length],
  ['原創課文句', 277, count('lines')],
  ['聽寫句', 105, COURSE_UNITS.reduce((s, u) => s + u.lines.filter(l => l.dictate).length, 0)],
  ['核心語塊', 171, count('chunks')],
  ['語法語用重點', 107, COURSE_UNITS.reduce((s, u) => s + u.focus.points.length, 0)],
  ['理解與推論題', 101, count('questions')],
  ['改錯題', 70, count('fixes')],
  ['真實世界驗收', 35, STAGES.reduce((s, st) => s + st.exit.length, 0)],
  ['程度檢測題', 21, PLACEMENT.length],
  ['外部書影音資料', 37, STAGES.reduce((s, st) => s + STAGE_MATERIALS[st.id].externalResources.length, 0)],
  ['階段避坑警示', 28, STAGES.reduce((s, st) => s + STAGE_MATERIALS[st.id].pitfalls.length, 0)],
  ['台灣母語破局心法', 7, TAIWAN_PLAYBOOK.length],
  ['漢越假朋友', 24, HANVIET_FALSE_FRIENDS.length],
  ['南北越高頻詞庫', 20, NORTH_SOUTH_ESSENTIALS.length],
  ['華語負遷移偵測', 24, LINTS.length],
  ['離線神經語音檔', 472, texts.size],
];
for (const [label, before, after] of growthChecks) {
  const pct = ((after - before) / before) * 100;
  assert.ok(pct >= 10, `${label} grew ${pct.toFixed(1)}% (${before} -> ${after}), must be >= 10%`);
}

// Verify curated materials catalog, complete learning hub (all 27 modules), Taiwan playbook, false friends, North-South matrix, toolkit, and exam benchmarks
const { ALL_NAV_ITEMS, MODULE_IDS, SPECIAL_TABS, readAppRoute, appRouteHash } = await import('../src/config/navigation.js');
const validTabs = new Set([...MODULE_IDS, ...SPECIAL_TABS]);
const expectedCatalogIds = ALL_NAV_ITEMS.map(item => item.id).filter(id => !['path', 'library'].includes(id));
for (const id of expectedCatalogIds) {
  const entry = MATERIAL_BY_ID[id];
  assert.ok(entry, `completeLearningCatalog missing module: ${id}`);
  assert.equal(entry.steps.length, 3, `${id}: needs 3-step complete study guide`);
  assert.ok(Object.hasOwn(UNIT_META, entry.nextUnit), `${id}: invalid nextUnit ${entry.nextUnit}`);
  assert.ok(entry.skills.length >= 1 && entry.skills.every(s => SKILL_ORDER.includes(s)), `${id}: valid skills`);
}
assert.equal(ALL_MATERIALS_CATALOG.length, expectedCatalogIds.length, 'catalog matches all navigable learning modules');

const SIMPLIFIED = /[们这个说话时间么过还没对为发会东车门开关见马鱼鸡买卖钱银饭馆汤点请谢问题号码电话机宾饮药医价贵乐欢听读写习网络视频软质报单账户员签证]/;
const MAINLAND = ['視頻', '質量', '信息', '軟件', '出租車', '網絡', '默認', '增值稅', '稅號', '服務員', '地鐵', '屏幕', '短信', '摩托車', '登機牌', '托運', '塑料', '渠道', '鼠標', '播客'];

assert.equal(ACCENT_TRACKS.length, 3);
assert.equal(TAIWAN_PLAYBOOK.length, 8);
assert.equal(HANVIET_FALSE_FRIENDS.length, 28);
assert.equal(new Set(HANVIET_FALSE_FRIENDS.map(item => item.vi)).size, 28, 'unique false friends');
assert.equal(NORTH_SOUTH_ESSENTIALS.length, 24);
assert.equal(new Set(NORTH_SOUTH_ESSENTIALS.map(item => item.id)).size, 24, 'unique North-South pairs');
assert.equal(DISCOURSE_PARTICLES.length, 12);
assert.equal(new Set(DISCOURSE_PARTICLES.map(item => item.id)).size, 12, 'unique discourse particles');
for (const p of DISCOURSE_PARTICLES) {
  assert.equal(p.exampleVi, p.exampleVi.normalize('NFC'), `${p.id}: NFC`);
  assert.ok(p.zh && p.exampleZh && p.trap, `${p.id}: complete particle metadata`);
}
assert.equal(DISCOURSE_PARTICLE_QUIZ.length, 6);
for (const q of DISCOURSE_PARTICLE_QUIZ) {
  assert.equal(new Set(q.options).size, 3, `${q.id}: 3 unique options`);
  assert.ok(q.options.includes(q.answer) && q.why && q.stemVi.includes('___'), `${q.id}: valid quiz item`);
}
assert.equal(TOOLKIT_GROUPS.length, 4);
assert.equal(EXAM_BENCHMARKS.length, 7);

for (const stage of STAGES) {
  const mat = STAGE_MATERIALS[stage.id];
  assert.ok(mat, `materials missing for ${stage.id}`);
  const ratioSum = SKILL_ORDER.reduce((sum, skill) => sum + mat.ratio[skill], 0);
  assert.equal(ratioSum, 100, `${stage.id}: 4-skill ratio must sum to 100`);
  assert.ok(mat.sitePrescriptions.length >= 5, `${stage.id}: at least 5 site prescriptions`);
  for (const item of mat.sitePrescriptions) {
    assert.ok(validTabs.has(item.tab), `${stage.id}: invalid tab ${item.tab}`);
    assert.ok(SKILL_ORDER.includes(item.skill), `${stage.id}: invalid skill ${item.skill}`);
  }
  assert.ok(mat.externalResources.length >= 6, `${stage.id}: at least 6 external resources`);
  for (const item of mat.externalResources) {
    assert.match(item.url, /^https:\/\//, `${stage.id}: https URL required for ${item.title}`);
    assert.ok(SKILL_ORDER.includes(item.skill), `${stage.id}: invalid ext skill ${item.skill}`);
  }
  assert.equal(mat.speakRubric.length, 4, `${stage.id}: 4 stage-specific speaking rubrics`);
  assert.ok(mat.pitfalls.length >= 5, `${stage.id}: at least 5 pitfalls`);
}

const fullTextBlob = JSON.stringify({
  ACCENT_TRACKS, STAGE_MATERIALS, HANVIET_FALSE_FRIENDS, NORTH_SOUTH_ESSENTIALS,
  DISCOURSE_PARTICLES, DISCOURSE_PARTICLE_QUIZ,
  TAIWAN_PLAYBOOK, TOOLKIT_GROUPS, EXAM_BENCHMARKS, PLACEMENT, ALL_MATERIALS_CATALOG,
  courseZh: COURSE_UNITS.map(u => [u.title, u.lines.map(l => l.zh), u.chunks.map(c => [c.zh, c.note]), u.focus, u.write.task, u.write.modelZh, u.fixes.map(f => f.why)]),
});
assert.equal(fullTextBlob.match(SIMPLIFIED), null, 'mastery content must use Traditional Chinese');
for (const term of MAINLAND) assert.ok(!fullTextBlob.includes(term), `mastery content should avoid mainland term: ${term}`);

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

// Diff, 24 transfer lints, placement report, state, diagnostics, and roadmap planner checks
const kinds = (a, b) => compareText(a, b).tokens.map(token => token.kind);
assert.deepEqual(kinds('Em khỏe.', 'em khoẻ'), ['ok', 'ok'], 'both tone placements are accepted');
assert.deepEqual(kinds('cảm ơn anh', 'cám on'), ['tone', 'mark', 'missing']);
assert.deepEqual(kinds('Tôi ăn phở', 'Tôi rất ăn phở'), ['ok', 'extra', 'ok', 'ok']);
assert.equal(compareText('Tôi ăn phở', '').score, 0);
assert.deepEqual(words('từ 1.200 lên'), ['từ', '1200', 'lên']);
assert.ok(LINTS.length >= 28, 'expanded 28 Taiwan Mandarin transfer lints');
assert(reviewWriting(COURSE_BY_ID['a1-day'], 'Tôi là rất vui.').hints.length, 'common transfer error is flagged');
assert(reviewWriting(COURSE_BY_ID['c1-register'], 'Chỗ này rất phương tiện.').hints.some(h => h.includes('假朋友')));
assert(reviewWriting(COURSE_BY_ID['a1-day'], 'Hôm nay buổi sáng tôi ngồi xe máy.').hints.length >= 2);
assert(reviewWriting(COURSE_BY_ID['a1-restaurant'], 'Tôi uống phở và bị khen rất nhiều.').hints.length >= 2);
assert(reviewWriting(COURSE_BY_ID['p0-numbers'], 'Này người hai mươi một tuổi và mười năm nghìn.').hints.length >= 3);
assert(reviewWriting(COURSE_BY_ID['b2-crisis-apology'], 'Cảm ơn cho anh, biểu tình vui nhất tối đa nhất và đang sẽ đi.').hints.length >= 3, 'new v2.37 transfer lints fire');
assert(!reviewWriting(COURSE_BY_ID['a1-day'], 'toi day luc bay gio').accented);
assert.ok(speakingFeedbackPrompt(COURSE_BY_ID['b2-negotiation']).includes('B2'));

const report = buildPlacementReport('b1', [
  { stage: 'p0', kind: 'listen', ok: true },
  { stage: 'p0', kind: 'read', ok: true },
  { stage: 'p0', kind: 'usage', ok: true },
  { stage: 'p0', kind: 'pragmatics', ok: false },
  { stage: 'b1', kind: 'listen', ok: false },
  { stage: 'b1', kind: 'read', ok: true },
  { stage: 'b1', kind: 'usage', ok: true },
  { stage: 'b1', kind: 'pragmatics', ok: false },
]);
assert.equal(report.stage, 'b1');
assert.equal(report.axes.length, 4);
assert.equal(report.weakest.key, 'pragmatics');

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
state = updateMastery(state, { type: 'exit', stage: 'p0', index: 5 }, now);
assert.equal(state.exits.p0[5], true, '6th exit task toggles cleanly');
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
state = updateMastery(state, { type: 'review', unit: 'p0-tones', score: 1, errors: { wrong: 2 } }, now + day);
assert.equal(state.units['p0-tones'].due, now + 4 * day);
assert.equal(state.errors.wrong, 2, 'review mistakes feed into error profile');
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

const store = new Map([['viet_a', '1'], ['viet.recall.offset.alphabet', '5'], ['macropol_lang', 'vi'], ['other', 'x']]);
const backup = exportProgress({ length: store.size, key: index => [...store.keys()][index], getItem: key => store.get(key) });
assert.deepEqual(readBackup(backup), [['viet_a', '1'], ['viet.recall.offset.alphabet', '5'], ['macropol_lang', 'vi']]);
assert.throws(() => readBackup('{"entries":{}}'));

assert.deepEqual(readAppRoute('#/mastery?unit=c2-debate&view=read'), { tab: 'mastery', unit: 'c2-debate', view: 'read' });
assert.deepEqual(readAppRoute('#/mastery?view=materials'), { tab: 'mastery', unit: undefined, view: 'materials' });
assert.deepEqual(readAppRoute('#/mastery?view=playbook'), { tab: 'mastery', unit: undefined, view: 'playbook' });
assert.deepEqual(readAppRoute('#/mastery?view=planner'), { tab: 'mastery', unit: undefined, view: 'planner' });
assert.equal(readAppRoute('#/mastery?unit=zzz').unit, undefined);
assert.equal(appRouteHash('mastery', { unit: 'c1-contract', view: 'write' }), '#/mastery?unit=c1-contract&view=write');
assert.equal(appRouteHash('mastery', { view: 'materials' }), '#/mastery?view=materials');
assert.equal(appRouteHash('mastery'), '#/mastery');

const audio = JSON.parse(readFileSync(new URL('../src/data/mastery/audio.json', import.meta.url), 'utf8'));
for (const text of texts.keys()) {
  const file = audio[text] && new URL(`../public/audio/${audio[text]}`, import.meta.url);
  assert(file && existsSync(file) && statSync(file).size > 1000, `missing audio: ${text}`);
}

// UI render & interaction smoke test for MasteryStudio, JourneyLibrary, CompleteStudyBar, Cloze Reading, Hint, Shared Telex & False Friend Quiz
mkdirSync('scripts/cache', { recursive: true });
const outBundle = path.resolve('scripts/cache/mastery-ui-test.mjs');
await build({
  stdin: {
    contents: `export { default as MasteryStudio } from './src/components/MasteryStudio.jsx'; export { default as JourneyLibrary } from './src/components/JourneyLibrary.jsx'; export { default as CompleteStudyBar } from './src/components/CompleteStudyBar.jsx'; export { buildClozeSegments, buildDictationHint } from './src/components/MasteryActivities.jsx'; export { searchSite } from './src/services/siteSearch.js';`,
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
const { MasteryStudio, JourneyLibrary, CompleteStudyBar, buildClozeSegments, buildDictationHint, searchSite } = await import(pathToFileURL(outBundle).href);
assert.ok(searchSite('學習資料方案').some(hit => hit.destination?.view === 'materials'));
assert.ok(searchSite('漢越假朋友').some(hit => hit.destination?.view === 'playbook'));
assert.ok(searchSite('週課表').some(hit => hit.destination?.view === 'planner'));
assert.ok(searchSite('語氣詞').some(hit => hit.destination?.view === 'playbook'));
assert.ok(searchSite('超商結帳').some(hit => hit.destination?.unit === 'p0-convenience'));
assert.ok(searchSite('六八體').some(hit => hit.destination?.unit === 'c2-idioms-poetry'));
assert.ok(searchSite('看懂合約條款').some(hit => hit.destination?.unit === 'c1-contract'));
assert.ok(searchSite('在餐廳點餐').some(hit => hit.destination?.unit === 'a1-restaurant'));

const segs = buildClozeSegments('Em ơi, cho anh gọi món nhé.', [{ vi: 'gọi món' }]);
assert.ok(segs.some(seg => seg.type === 'blank' && seg.value === 'gọi món'), 'cloze segment matches plain chunk');
assert.equal(buildDictationHint('Chào anh.'), 'C___ a__.', 'dictation skeleton hint preserves first letter');

const mem = new Map();
const mockStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), get length() { return mem.size; }, key: i => [...mem.keys()][i] };
globalThis.localStorage = mockStorage;
globalThis.window = { scrollTo() {}, addEventListener() {}, removeEventListener() {} };
globalThis.requestAnimationFrame = cb => { cb(); return 0; };

// Test global Telex state sync & unified 8-engine cross-site progress/due aggregation
let telexObserved = null;
const unsubTelex = subscribeTelex(v => { telexObserved = v; });
assert.equal(isTelexEnabled(), true, 'global Telex defaults enabled');
assert.equal(applyTelexIfEnabled('d', 'dd'), 'đ');
setTelexEnabled(false);
assert.equal(telexObserved, false);
assert.equal(applyTelexIfEnabled('d', 'dd'), 'dd', 'disabled Telex passes ASCII through');
setTelexEnabled(true);
assert.equal(telexObserved, true);
unsubTelex();

markModuleStudied('grammar', now, mockStorage);
mem.set('viet_srs_flashcards', JSON.stringify({ w1: { reviews: 2, interval: 16, dueDate: now - 1000 } }));
mem.set('viet_listening_study_v1', JSON.stringify({ l1: { level: 1, due: now - 1000, earned: true } }));
mem.set('viet_quest_progress_v2', JSON.stringify({ nodes: { 'u1-n1': { done: true } }, mistakesBank: { q1: { q: { id: 'q1' }, dueAt: now - 500 } } }));
mem.set('viet_bridge_v1_grammar', JSON.stringify({ level: 1, due: now - 500, completed: 1 }));
mem.set('viet_kp_mastered_v1_grammar', JSON.stringify([0, 1, 2]));
mem.set('viet_global_bookmarks', JSON.stringify([{ id: 'b1', viet: 'cảm ơn' }]));
const unified = collectSiteLearningState(now, mockStorage);
assert.equal(unified.totalDue, 4, 'aggregates due items across flashcards, listening, quest & knowledge bridge');
assert.equal(unified.moduleProgress.grammar, '已練 1 次');
assert.equal(unified.moduleProgress.quest, '1 / 32 關');
assert.equal(unified.knowledge.masteredPoints, 3);
assert.equal(unified.bookmarkCount, 1);
assert.ok(unified.moduleProgress.flashcards.includes('已練 1 詞'));
mem.clear();

let tree;
const mount = props => act(() => {
  tree = TestRenderer.create(React.createElement(MasteryStudio, { accent: 'north', onNavigate() {}, onOpen() {}, ...props }));
});
const nodeText = node => (typeof node === 'string' || typeof node === 'number' ? String(node) : (node?.children || []).map(nodeText).join(''));

for (const view of [undefined, 'materials', 'playbook', 'planner', 'placement']) {
  mount({ view });
  const text = JSON.stringify(tree.toJSON());
  assert.ok(!text.includes('undefined') && !text.includes('NaN'), `clean render for view=${view}`);
  if (view === 'playbook') {
    const particleBtn = tree.root.findAllByType('button').find(b => nodeText(b).includes('開啟語氣詞情境測驗'));
    assert.ok(particleBtn, 'discourse particle quiz toggle exists');
    act(() => particleBtn.props.onClick());
    assert.ok(nodeText(tree.toJSON()).includes('第 1 / 6 題'), 'discourse particle quiz activates');
    const quizBtn = tree.root.findAllByType('button').find(b => nodeText(b).includes('開啟極速防踩雷測驗'));
    assert.ok(quizBtn, 'false friend quiz toggle exists');
    act(() => quizBtn.props.onClick());
    assert.ok(nodeText(tree.toJSON()).includes('第 1 / 8 題'), 'false friend quiz activates');
  }
  act(() => tree.unmount());
}
for (const [unitId, view] of [
  ['p0-time', 'listen'],
  ['p0-convenience', 'listen'],
  ['a1-hotel', 'read'],
  ['a2-bank-sim', 'read'],
  ['b1-health-habit', 'speak'],
  ['b2-crisis-apology', 'write'],
  ['c1-market-brief', 'write'],
  ['c2-idioms-poetry', 'read'],
  ['a1-restaurant', 'read'],
]) {
  mount({ unitId, view });
  const text = JSON.stringify(tree.toJSON());
  assert.ok(!text.includes('undefined') && !text.includes('NaN'), `clean unit render for ${unitId}/${view}`);
  if (unitId === 'p0-time' && view === 'listen') {
    const telexToggles = tree.root.findAllByType('button').filter(b => nodeText(b).includes('內建 Telex'));
    assert.equal(telexToggles.length, 1, 'simplified single shared Telex bar per step');
  }
  if (unitId === 'a1-restaurant' && view === 'read') {
    const clozeBtn = tree.root.findAllByType('button').find(b => nodeText(b).includes('語塊挖空自測'));
    assert.ok(clozeBtn, 'cloze reading toggle exists');
    act(() => clozeBtn.props.onClick());
    assert.ok(nodeText(tree.toJSON()).includes('［回想語塊］'), 'cloze masks chunks');
  }
  act(() => tree.unmount());
}

// Verify JourneyLibrary Complete Learning Hub & CompleteStudyBar companion ribbon
act(() => {
  tree = TestRenderer.create(React.createElement(JourneyLibrary, { onNavigate() {}, onStartStudy() {}, onOpenSearch() {}, selectedAccent: 'north' }));
});
assert.equal(tree.root.findAllByType('article').length, ALL_MATERIALS_CATALOG.length, 'library lists all 27 learning materials');
const proFilter = tree.root.findAllByType('button').find(b => nodeText(b) === '職場政經與進階驗收');
act(() => proFilter.props.onClick());
assert.ok(tree.root.findAllByType('article').length < ALL_MATERIALS_CATALOG.length, 'pillar filter narrows library');
act(() => tree.unmount());

act(() => {
  tree = TestRenderer.create(React.createElement(CompleteStudyBar, { moduleId: 'grammar', onNavigate() {} }));
});
assert.ok(nodeText(tree.toJSON()).includes('A1–C1'));
const expandBtn = tree.root.findAllByType('button').find(b => nodeText(b).includes('完整練法'));
act(() => expandBtn.props.onClick());
const checkinBtn = tree.root.findAllByType('button').find(b => nodeText(b).includes('標記本次已練完'));
act(() => checkinBtn.props.onClick());
assert.ok(nodeText(tree.toJSON()).includes('已記錄完成'));
act(() => tree.unmount());

delete globalThis.window;
delete globalThis.localStorage;
delete globalThis.requestAnimationFrame;

const minGrowth = Math.min(...growthChecks.map(([, before, after]) => ((after - before) / before) * 100));
console.log(`mastery ok · 42 units · ${count('lines')} lines · ${count('chunks')} chunks · ${count('questions')} questions · ${PLACEMENT.length} placement · ${DISCOURSE_PARTICLES.length} particles · ${texts.size} clips · ${ALL_MATERIALS_CATALOG.length} unified materials · min growth +${minGrowth.toFixed(1)}%`);
