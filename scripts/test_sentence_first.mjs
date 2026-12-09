import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { CORE_SENTENCES, DAILY_SENTENCES, SENTENCE_CATEGORIES, SENTENCE_PATTERNS, patternSlots, renderPattern } from '../src/data/sentenceFirst.js';
import { SENTENCE_DIALOGUES } from '../src/data/sentenceFirstDialogues.js';
import { appRouteHash, readAppRoute } from '../src/config/navigation.js';
import { DAY_MS, RELEARN_MS } from '../src/services/flashcardScheduler.js';
import { dueSentenceReviews, emptySentenceProgress, isSentenceMastered, loadSentenceProgress, makeSentencePlan, PLAN_MINUTES, recordSentenceProgress, SENTENCE_STORAGE, sentenceDashboard, sentenceMatches } from '../src/services/sentenceFirstProgress.js';

const now = new Date(2026, 11, 9, 14).getTime();
const answer = (state, id, skill, correct, time = now, extras = {}) =>
  recordSentenceProgress(state, { id, skill, correct, seconds: 45, ...extras }, time);

test('curriculum count, ID stability, distinct models, translations and grammar', () => {
  assert.equal(SENTENCE_CATEGORIES.length, 15);
  assert.equal(DAILY_SENTENCES.length, 300);
  assert.equal(CORE_SENTENCES.length, 30);
  assert.equal(new Set(DAILY_SENTENCES.map(item => item.vi.normalize('NFC').toLocaleLowerCase('vi'))).size, 300);
  assert.equal(new Set(DAILY_SENTENCES.map(item => item.zh)).size, 300);
  for (const category of SENTENCE_CATEGORIES) {
    assert.equal(DAILY_SENTENCES.filter(item => item.category === category.id).length, 20);
  }
  DAILY_SENTENCES.forEach((item, i) => {
    assert.equal(item.id, 'DAILY-' + String(i + 1).padStart(3, '0'));
    assert.match(item.zh, /\p{Script=Han}/u);
    assert.match(item.grammar, /\p{Script=Han}/u);
    assert.equal(item.vi.normalize('NFC'), item.vi);
    assert.doesNotMatch(item.vi, /[~|\p{Script=Han}]|undefined/u);
    assert.ok(item.chunks.every(part => part.zh && /\p{L}/u.test(part.vi)));
    assert.equal(item.version, 1);
    assert.equal(item.language, 'vi');
  });
  const examples = CORE_SENTENCES.flatMap(item => item.examples.map(example => example.vi));
  assert.equal(new Set(examples).size, 150);
  assert(!DAILY_SENTENCES.some(item => examples.includes(item.vi)), 'examples should be different from daily models');
  CORE_SENTENCES.forEach((item, i) => {
    assert.equal(item.id, 'CORE-' + String(i + 1).padStart(3, '0'));
    const model = DAILY_SENTENCES.find(daily => daily.id === item.dailyId);
    assert.equal(model.coreId, item.id);
    assert.equal(item.vi, model.vi);
    assert.ok(item.pattern && item.coreNote);
    assert.equal(item.examples.length, 5);
    assert.ok(item.examples.every(example => /\p{Script=Han}/u.test(example.zh)));
  });
});

test('pattern combinations render more than 3,000 distinct Vietnamese lines', () => {
  const all = new Set();
  for (const item of SENTENCE_PATTERNS) {
    const lengths = patternSlots(item).map(([, options]) => options.length);
    for (let i = 0; i < lengths[0]; i++) {
      for (let j = 0; j < lengths[1]; j++) {
        for (let k = 0; k < lengths[2]; k++) {
          for (let form = 0; form < lengths[3]; form++) {
            const line = renderPattern(item, [i, j, k, form]);
            assert.doesNotMatch(line.vi, /undefined|\p{Script=Han}/u);
            assert.match(line.zh, /\p{Script=Han}/u);
            assert.equal(line.blank.text.replace('＿＿', line.blank.answer), line.vi);
            all.add(line.vi);
          }
        }
      }
    }
  }
  assert.equal(all.size, 3750);
  assert.equal(renderPattern(SENTENCE_PATTERNS[0], [0, 0, 0, 2]).vi, 'Em có muốn đi bộ sáng mai không');
  assert.equal(renderPattern(SENTENCE_PATTERNS[2], [1, 1, 0, 1]).vi, 'Mình không thể tập yoga sáng mai');
  assert.equal(renderPattern(SENTENCE_PATTERNS[3], [1, 0, 2, 1]).vi, 'Hai chai nước hết một trăm ngàn đồng');
});

test('eight independent dialogues and the shipped audio manifest', () => {
  const manifest = JSON.parse(readFileSync(new URL('../src/data/sentenceFirstAudio.json', import.meta.url), 'utf8'));
  assert.equal(SENTENCE_DIALOGUES.length, 8);
  const turns = SENTENCE_DIALOGUES.flatMap(scene => {
    assert.equal(scene.turns.length, 3);
    return scene.turns.map(turn => {
      assert.ok(DAILY_SENTENCES.find(item => item.id === turn.dailyId));
      assert.ok(turn.zh && turn.goal && turn.cue);
      return turn.vi;
    });
  });
  const expected = new Set([
    ...DAILY_SENTENCES.flatMap(item => [item.vi, item.formal].filter(Boolean)),
    ...CORE_SENTENCES.flatMap(item => [...item.examples, ...item.chunks].map(line => line.vi)),
    ...turns,
  ]);
  for (const text of expected) assert.ok(manifest[text], text);
  for (const file of Object.values(manifest)) {
    assert.match(file, /^[a-z0-9/-]+\.mp3$/i);
    assert.ok(statSync(new URL('../public/audio/' + file, import.meta.url)).size > 200, file);
  }
});

test('answer comparison handles Vietnamese Unicode and preserves phonemic marks', () => {
  assert.ok(sentenceMatches('  CẢM ƠN chị NHIỀU!  '.normalize('NFD'), ['Cảm ơn chị nhiều']));
  assert.ok(sentenceMatches('Anh có thể nói lại giúp em được không ạ?', ['Anh nói lại được không', 'Anh có thể nói lại giúp em được không ạ?']));
  assert.equal(sentenceMatches('Cam on chi nhieu', ['Cảm ơn chị nhiều']), false);
  assert.equal(sentenceMatches('Ban', ['Bán']), false);
});

test('cap time, keep ability-specific mistakes and separate collection progress', () => {
  let data = emptySentenceProgress();
  data = answer(data, 'CORE-001', 'speak', null);
  assert.equal(data.cards['CORE-001'].speak.checked, 0);
  assert.equal(sentenceDashboard(data, now).core.complete, 0);
  data = answer(data, 'CORE-001', 'recall', false, now, { seconds: 10000 });
  data = answer(data, 'CORE-001', 'read', true);
  assert.equal(data.cards['CORE-001'].recall.dueDate, now + RELEARN_MS);
  assert.equal(dueSentenceReviews(data, now).length, 0);
  assert.deepEqual(dueSentenceReviews(data, now + RELEARN_MS).map(item => [item.skill, item.missed]), [['recall', true]]);
  const stats = sentenceDashboard(data, now);
  assert.equal(stats.core.complete, 1);
  assert.equal(stats.daily.complete, 0);
  assert.equal(stats.core.mastered, 0);
  assert.equal(stats.seconds, 270);
  assert.equal(stats.trend.length, 30);
  assert.equal(stats.skills.speak.attempts, 1);
});

test('same-day reporting cannot accelerate mastery, elapsed SRS reviews can', () => {
  let state = emptySentenceProgress();
  for (const skill of ['read', 'recall']) {
    for (let i = 0; i < 8; i++) state = answer(state, 'CORE-001', skill, true);
    assert.equal(state.cards['CORE-001'][skill].repetitions, 1);
    for (let i = 0; i < 2; i++) {
      state = answer(state, 'CORE-001', skill, true, state.cards['CORE-001'][skill].dueDate);
    }
  }
  assert.equal(isSentenceMastered(state.cards['CORE-001']), true);
});

test('daily time budgets, due-first and adaptive new-phrase quota', () => {
  const state = emptySentenceProgress();
  for (const [index, minutes] of PLAN_MINUTES.entries()) {
    const plan = makeSentencePlan({ ...state, minutes }, now);
    assert.ok(plan.length && plan.length <= [4, 7, 10, 18, 32][index]);
    assert.equal(plan[0].id, 'CORE-001');
    assert.equal(plan[0].kind, 'new');
    assert.equal(new Set(plan.map(item => item.id + ':' + item.skill)).size, plan.length);
  }
  const missed = answer(state, 'DAILY-050', 'listen', false, now - DAY_MS);
  assert.equal(makeSentencePlan(missed, now)[0].id, 'DAILY-050');
  const strong = { ...state, minutes: 30 };
  const weak = { ...state, minutes: 30 };
  const calculate = data => makeSentencePlan(data, now).filter(item => item.kind === 'new').length;
  assert(calculate({ ...strong, days: { '2026-12-09': { checked: 10, correct: 10 } } }) >
    calculate({ ...weak, days: { '2026-12-09': { checked: 10, correct: 1 } } }));
});

test('isolated storage, deep links and existing hash routes', () => {
  const data = recordSentenceProgress(emptySentenceProgress(), { type: 'favorite', id: 'DAILY-121' }, now);
  const store = new Map([[SENTENCE_STORAGE, JSON.stringify(data)], ['viet_journey_goal', 'work']]);
  assert.deepEqual(loadSentenceProgress({ getItem: key => store.get(key) }), data);
  assert.deepEqual(loadSentenceProgress({ getItem: () => 'corrupted' }), emptySentenceProgress());
  assert.equal(store.get('viet_journey_goal'), 'work');
  for (const [view, sentence] of [['core', 'CORE-030'], ['daily', 'DAILY-300'], ['today', undefined]]) {
    assert.deepEqual(readAppRoute(appRouteHash('sentences', { view, sentence })), { tab: 'sentences', view, sentence });
  }
  assert.equal(readAppRoute('#/sentences?view=daily&sentence=DAILY-301').sentence, undefined);
  assert.equal(readAppRoute('#/sentences?view=core&sentence=CORE-000').sentence, undefined);
  assert.equal(readAppRoute('#/library').tab, 'library');
  assert.equal(readAppRoute('#/dialogvideo?episode=7').episode, 7);
});
