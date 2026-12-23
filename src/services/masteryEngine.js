import { STAGES, STAGE_BY_ID, UNIT_INDEX, UNIT_META } from '../data/mastery/stages.js';

export const MASTERY_STORAGE = 'viet_mastery_v1';
export const SKILL_ORDER = ['listen', 'read', 'speak', 'write'];
export const PASS = 0.8;
export const REVIEW_DAYS = [1, 3, 7, 21, 60];
export const DAILY_MINUTES = [15, 30, 60, 120];
const DAY = 86400000;
const object = value => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});

export const emptyMastery = () => ({ version: 1, units: {}, exits: {}, start: null, minutes: 30 });

export function loadMastery(storage) {
  try {
    const raw = JSON.parse((storage ?? globalThis.localStorage).getItem(MASTERY_STORAGE));
    if (raw?.version === 1) return {
      version: 1, units: object(raw.units), exits: object(raw.exits),
      start: Object.hasOwn(STAGE_BY_ID, raw.start) ? raw.start : null,
      minutes: DAILY_MINUTES.includes(raw.minutes) ? raw.minutes : 30,
    };
  } catch { /* Storage may be blocked. */ }
  return emptyMastery();
}

export const isUnitDone = record => SKILL_ORDER.every(skill => record?.skills?.[skill]?.passed);

export function updateMastery(state, event, now = Date.now()) {
  if (event.type === 'minutes' && DAILY_MINUTES.includes(event.value)) return { ...state, minutes: event.value };
  if (event.type === 'start' && Object.hasOwn(STAGE_BY_ID, event.stage)) return { ...state, start: event.stage };
  if (event.type === 'exit' && Object.hasOwn(STAGE_BY_ID, event.stage) && event.index >= 0 && event.index < 4) {
    const marks = Array.from({ length: 4 }, (_, index) => Boolean(state.exits[event.stage]?.[index]));
    marks[event.index] = !marks[event.index];
    return { ...state, exits: { ...state.exits, [event.stage]: marks } };
  }
  if (!Object.hasOwn(UNIT_META, event.unit)) return state;
  const record = object(state.units[event.unit]);
  if (event.type === 'skill' && SKILL_ORDER.includes(event.skill)) {
    const score = Math.min(1, Math.max(0, Number(event.score) || 0));
    const previous = record.skills?.[event.skill];
    const skills = { ...record.skills, [event.skill]: {
      best: Math.max(previous?.best || 0, score), passed: Boolean(previous?.passed || event.passed), at: now,
    } };
    const next = { ...record, skills };
    if (isUnitDone(next) && !record.due) Object.assign(next, { step: 0, due: now + REVIEW_DAYS[0] * DAY });
    return { ...state, units: { ...state.units, [event.unit]: next } };
  }
  // Practising before the due date never moves the schedule.
  if (event.type === 'review' && record.due && record.due <= now) {
    const step = event.score >= PASS ? Math.min((record.step || 0) + 1, REVIEW_DAYS.length - 1) : 0;
    return { ...state, units: { ...state.units, [event.unit]: { ...record, step, due: now + REVIEW_DAYS[step] * DAY } } };
  }
  return state;
}

export function masteryOverview(state, now = Date.now()) {
  const startIndex = Math.max(0, STAGES.findIndex(stage => stage.id === state.start));
  const stages = STAGES.map((stage, index) => {
    const done = stage.units.filter(unit => isUnitDone(state.units[unit.id])).length;
    const exits = (state.exits[stage.id] || []).filter(Boolean).length;
    return { stage, done, exits, skipped: index < startIndex && done === 0, complete: done === stage.units.length && exits === 4 };
  });
  const ordered = [...UNIT_INDEX.filter(unit => STAGES.findIndex(stage => stage.id === unit.stage) >= startIndex)];
  const unit = ordered.find(item => !isUnitDone(state.units[item.id])) || null;
  const skill = unit && SKILL_ORDER.find(item => !state.units[unit.id]?.skills?.[item]?.passed);
  const due = UNIT_INDEX.filter(item => state.units[item.id]?.due <= now)
    .sort((a, b) => state.units[a.id].due - state.units[b.id].due);
  const current = STAGE_BY_ID[unit?.stage || 'c2'];
  return {
    stages, unit, skill, due, current, started: Boolean(state.start) || Object.keys(state.units).length > 0,
    done: stages.reduce((sum, item) => sum + item.done, 0), total: UNIT_INDEX.length,
  };
}

/** One review, the next skill, then the other strands, scaled to the time available. */
export function todayPlan(state, now = Date.now()) {
  const { unit, skill, due, current } = masteryOverview(state, now);
  const share = fraction => Math.max(5, Math.round(state.minutes * fraction / 5) * 5);
  const plan = [];
  if (due.length) plan.push({ kind: 'review', unit: due[0], minutes: 5 });
  if (unit) plan.push({ kind: 'unit', unit, skill, minutes: share(0.4) });
  const extras = state.minutes >= 120 ? 4 : state.minutes >= 60 ? 3 : state.minutes >= 30 ? 2 : 1;
  const day = Math.floor(now / DAY);
  // The lesson step covers one strand already, so the remaining time rotates through the rest.
  const covered = skill === 'listen' || skill === 'read' ? 'input' : 'output';
  const others = current.support.filter(item => !unit || extras === 4 || item.strand !== covered);
  for (let index = 0; index < Math.min(extras, others.length); index += 1) {
    plan.push({ kind: 'support', ...others[(day + index) % others.length], minutes: share(0.6 / extras) });
  }
  return plan;
}

const TONES = /[\u0300\u0301\u0303\u0309\u0323]/gu;
export const words = text => text.normalize('NFC').toLocaleLowerCase('vi')
  .replace(/(\d)[.,](?=\d)/gu, '$1').match(/[\p{L}\p{M}\p{N}]+/gu) || [];
// khỏe and khoẻ are the same word in two spelling conventions, so the tone moves to the end.
const canonical = word => {
  const parts = word.normalize('NFD');
  return parts.replace(TONES, '').normalize('NFC') + (parts.match(TONES)?.join('') || '');
};
const withoutTone = word => word.normalize('NFD').replace(TONES, '').normalize('NFC');
const plain = word => word.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gu, 'd');
const relation = (a, b) => (canonical(a) === canonical(b) ? 'ok'
  : withoutTone(a) === withoutTone(b) ? 'tone' : plain(a) === plain(b) ? 'mark' : 'wrong');
const COST = { ok: 0, tone: 0.5, mark: 0.6, wrong: 1.1 };

/** Aligns a typed sentence with the model and names what differs in each word. */
export function compareText(expected, typed) {
  const model = words(expected);
  const input = words(typed);
  const table = Array.from({ length: model.length + 1 }, (_, i) => Array.from({ length: input.length + 1 }, (_, j) => i + j));
  for (let i = 1; i <= model.length; i += 1) for (let j = 1; j <= input.length; j += 1) {
    table[i][j] = Math.min(table[i - 1][j] + 1, table[i][j - 1] + 1,
      table[i - 1][j - 1] + COST[relation(model[i - 1], input[j - 1])]);
  }
  const tokens = [];
  let extra = 0;
  let i = model.length;
  let j = input.length;
  while (i || j) {
    const kind = i && j ? relation(model[i - 1], input[j - 1]) : null;
    if (kind && Math.abs(table[i][j] - table[i - 1][j - 1] - COST[kind]) < 1e-9) {
      tokens.unshift({ word: model[i - 1], typed: input[j - 1], kind });
      i -= 1; j -= 1;
    } else if (i && Math.abs(table[i][j] - table[i - 1][j] - 1) < 1e-9) {
      tokens.unshift({ word: model[i - 1], typed: '', kind: 'missing' });
      i -= 1;
    } else {
      tokens.unshift({ word: '', typed: input[j - 1], kind: 'extra' });
      extra += 1; j -= 1;
    }
  }
  const right = tokens.filter(token => token.kind === 'ok').length;
  return { tokens, score: model.length ? right / (model.length + extra) : 0 };
}

const edge = pattern => new RegExp(`(?<!\\p{L})(?:${pattern})(?!\\p{L})`, 'iu');
const LINTS = [
  [edge('là (?:rất|đẹp|mệt|đói|vui|buồn|khỏe|bận|đắt|rẻ|ngon|cao|thấp)'), '形容詞當謂語通常不加 là：Tôi rất vui。'],
  [edge('rất \\p{L}+ (?:lắm|quá)'), 'rất 與 lắm／quá 擇一：rất ngon 或 ngon lắm。'],
  [edge('(?:một|hai|ba) cái người'), '人的量詞不用 cái：một người。'],
  [edge('đều cũng|cũng đều'), 'đều 與 cũng 多半只需要一個。'],
  [edge('không có (?:đi|ăn|làm|học|nói|biết|hiểu)'), '書面語否定動作用 không 或 chưa，不加 có。'],
  [edge('dị ứng cho'), '「對……過敏」是 dị ứng với。'],
  [edge('theo tôi (?:nghĩ|thấy)'), 'theo tôi 與 tôi nghĩ 擇一。'],
];

/** Observable features only. Meaning and naturalness still need a human reader. */
export function reviewWriting(unit, text) {
  const value = text.normalize('NFC');
  const list = words(value);
  const letters = list.filter(word => /\p{L}/u.test(word));
  const marked = letters.filter(word => plain(word) !== word).length;
  const checks = unit.checks.map(check => ({ label: check.label, ok: check.test.test(value) }));
  const enough = list.length >= unit.write.minWords;
  // Running Vietnamese text carries diacritics on well over half of its syllables.
  const accented = letters.length > 0 && marked / letters.length >= 0.4;
  const copied = list.length > 0 && compareText(unit.write.model, value).score > 0.9;
  const met = checks.filter(check => check.ok).length + Number(enough) + Number(accented);
  return {
    count: list.length, enough, accented, copied, checks,
    hints: LINTS.filter(([pattern]) => pattern.test(value)).map(([, hint]) => hint),
    score: met / (checks.length + 2), passed: met === checks.length + 2 && !copied,
  };
}

export function feedbackPrompt(unit, text) {
  const stage = STAGE_BY_ID[unit.stage];
  return `你是越南語寫作老師。學生的母語是台灣華語，程度目標 ${stage.cefr}。
題目：${unit.write.task}

請用繁體中文回饋：
1. 先用一句話說你讀懂了什麼，確認意思有傳達。
2. 列出最多五個最影響理解或得體的問題：原句 → 修改 → 原因。先看語序、稱謂與語域，再看拼字聲調。
3. 指出兩個用得好的地方。
4. 給一個改寫版本，保留我的內容，難度不要超過目標程度太多。
5. 出兩題小練習，針對我的錯誤。
不確定母語者是否會這樣說時，請直接說明不確定。

我的作文：
${text}`;
}

/** Progress lives in one browser, so a long course needs a portable copy. */
export function exportProgress(storage) {
  const entries = {};
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key?.startsWith('viet_')) entries[key] = storage.getItem(key);
  }
  return JSON.stringify({ app: 'viet-learning-hub', version: 1, entries }, null, 2);
}

export function readBackup(text) {
  const data = JSON.parse(text);
  const entries = data?.app === 'viet-learning-hub' && data.version === 1
    ? Object.entries(object(data.entries)).filter(([key, value]) => key.startsWith('viet_') && typeof value === 'string') : [];
  if (!entries.length) throw new Error('Not a progress backup');
  return entries;
}
