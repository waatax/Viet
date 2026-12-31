import { STAGES, STAGE_BY_ID, UNIT_INDEX, UNIT_META, SKILL_NAMES } from '../data/mastery/stages.js';
import { ACCENT_TRACKS, STAGE_MATERIALS } from '../data/mastery/materials.js';

export const MASTERY_STORAGE = 'viet_mastery_v1';
export const SKILL_ORDER = ['listen', 'read', 'speak', 'write'];
export const PASS = 0.8;
export const REVIEW_DAYS = [1, 3, 7, 21, 60];
export const DAILY_MINUTES = [15, 30, 60, 90, 120, 180];
const DAY = 86400000;
const ERROR_KEYS = ['tone', 'mark', 'wrong', 'missing', 'extra'];
const VALID_ACCENTS = new Set(ACCENT_TRACKS.map(item => item.id));
const object = value => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});

const emptyErrors = () => ({ tone: 0, mark: 0, wrong: 0, missing: 0, extra: 0 });
const cleanErrors = raw => {
  const src = object(raw);
  const out = emptyErrors();
  for (const key of ERROR_KEYS) {
    const num = Number(src[key]);
    out[key] = Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
  }
  return out;
};

export const emptyMastery = () => ({
  version: 1, units: {}, exits: {}, start: null, minutes: 30, accentTrack: 'both', errors: emptyErrors(),
});

export function loadMastery(storage) {
  try {
    const raw = JSON.parse((storage ?? globalThis.localStorage).getItem(MASTERY_STORAGE));
    if (raw?.version === 1) return {
      version: 1,
      units: object(raw.units),
      exits: object(raw.exits),
      start: Object.hasOwn(STAGE_BY_ID, raw.start) ? raw.start : null,
      minutes: DAILY_MINUTES.includes(raw.minutes) ? raw.minutes : 30,
      accentTrack: VALID_ACCENTS.has(raw.accentTrack) ? raw.accentTrack : 'both',
      errors: cleanErrors(raw.errors),
    };
  } catch { /* Storage may be blocked. */ }
  return emptyMastery();
}

export const isUnitDone = record => SKILL_ORDER.every(skill => record?.skills?.[skill]?.passed);

export function updateMastery(state, event, now = Date.now()) {
  if (event.type === 'minutes' && DAILY_MINUTES.includes(event.value)) return { ...state, minutes: event.value };
  if (event.type === 'accent' && VALID_ACCENTS.has(event.value)) return { ...state, accentTrack: event.value };
  if (event.type === 'resetErrors') return { ...state, errors: emptyErrors() };
  if (event.type === 'start' && Object.hasOwn(STAGE_BY_ID, event.stage)) return { ...state, start: event.stage };
  if (event.type === 'exit' && Object.hasOwn(STAGE_BY_ID, event.stage)) {
    const count = STAGE_BY_ID[event.stage].exit.length;
    if (event.index >= 0 && event.index < count) {
      const marks = Array.from({ length: count }, (_, index) => Boolean(state.exits[event.stage]?.[index]));
      marks[event.index] = !marks[event.index];
      return { ...state, exits: { ...state.exits, [event.stage]: marks } };
    }
    return state;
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
    let errors = cleanErrors(state.errors);
    if (event.errors && typeof event.errors === 'object') {
      errors = { ...errors };
      for (const key of ERROR_KEYS) {
        const delta = Number(event.errors[key]);
        if (Number.isFinite(delta) && delta > 0) errors[key] += Math.floor(delta);
      }
    }
    return { ...state, errors, units: { ...state.units, [event.unit]: next } };
  }
  // Practising before the due date never moves the schedule.
  if (event.type === 'review' && record.due && record.due <= now) {
    const step = event.score >= PASS ? Math.min((record.step || 0) + 1, REVIEW_DAYS.length - 1) : 0;
    let errors = cleanErrors(state.errors);
    if (event.errors && typeof event.errors === 'object') {
      errors = { ...errors };
      for (const key of ERROR_KEYS) {
        const delta = Number(event.errors[key]);
        if (Number.isFinite(delta) && delta > 0) errors[key] += Math.floor(delta);
      }
    }
    return { ...state, errors, units: { ...state.units, [event.unit]: { ...record, step, due: now + REVIEW_DAYS[step] * DAY } } };
  }
  return state;
}

export function masteryOverview(state, now = Date.now()) {
  const startIndex = Math.max(0, STAGES.findIndex(stage => stage.id === state.start));
  const stages = STAGES.map((stage, index) => {
    const done = stage.units.filter(unit => isUnitDone(state.units[unit.id])).length;
    const exits = (state.exits[stage.id] || []).slice(0, stage.exit.length).filter(Boolean).length;
    return { stage, done, exits, skipped: index < startIndex && done === 0, complete: done === stage.units.length && exits === stage.exit.length };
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

/** Per-skill mastery breakdown across all 28 units for the 4-skill dashboard. */
export function skillProgress(state) {
  const bySkill = Object.fromEntries(SKILL_ORDER.map(skill => [skill, { passed: 0, attempted: 0, total: UNIT_INDEX.length, avgBest: 0 }]));
  for (const unit of UNIT_INDEX) {
    const skills = state.units?.[unit.id]?.skills;
    if (!skills) continue;
    for (const skill of SKILL_ORDER) {
      const entry = skills[skill];
      if (!entry) continue;
      bySkill[skill].attempted += 1;
      bySkill[skill].avgBest += Number(entry.best) || 0;
      if (entry.passed) bySkill[skill].passed += 1;
    }
  }
  for (const skill of SKILL_ORDER) {
    bySkill[skill].avgBest = bySkill[skill].attempted ? bySkill[skill].avgBest / bySkill[skill].attempted : 0;
  }
  const totalStepsDone = SKILL_ORDER.reduce((sum, skill) => sum + bySkill[skill].passed, 0);
  const weakestSkill = [...SKILL_ORDER].sort((a, b) => bySkill[a].passed - bySkill[b].passed || bySkill[a].avgBest - bySkill[b].avgBest)[0];
  return {
    bySkill,
    totalUnits: UNIT_INDEX.length,
    totalStepsDone,
    totalStepsPossible: UNIT_INDEX.length * SKILL_ORDER.length,
    weakestSkill,
  };
}

/** Diagnoses dominant dictation error patterns and prescribes the exact remediation drill. */
export function errorProfile(state) {
  const counts = cleanErrors(state?.errors);
  const total = ERROR_KEYS.reduce((sum, key) => sum + counts[key], 0);
  if (!total) return { counts, total: 0, topKind: null, advice: null, drillTab: null, drillLabel: null };
  const ranked = [...ERROR_KEYS].sort((a, b) => counts[b] - counts[a]);
  const topKind = ranked[0];
  const prescriptions = {
    tone: {
      advice: '最近聽寫中「聲調錯誤」占比最高。建議先用 0.75× 慢速重聽，特別留意外形相似的問聲（̉）、跌聲（˜）與重聲（.）。',
      drillTab: 'tonegame',
      drillLabel: '前往聲調聽力特訓',
    },
    mark: {
      advice: '最近「母音符號與 đ」錯誤較多（如 u/ư、o/ô/ơ、a/ă/â、d/đ）。建議對照嘴形與 Telex 按鍵再練一輪。',
      drillTab: 'alphabet',
      drillLabel: '複習母音與字母解碼',
    },
    wrong: {
      advice: '最近「用字辨識」錯誤較多。建議先盲聽兩遍抓語意，再把生詞加入生詞本或用閃卡做聽音選義。',
      drillTab: 'flashcards',
      drillLabel: '刷高頻詞聽音閃卡',
    },
    missing: {
      advice: '最近常「漏聽小詞或語氣詞」（如 đã / rồi / ạ / mà）。建議開啟慢速逐句停頓跟讀，建立整組語塊記憶。',
      drillTab: 'listen',
      drillLabel: '打開隨身聽逐句精聽',
    },
    extra: {
      advice: '最近偶爾多打字詞，多半源自中文語序慣性。聽寫時專注捕捉實際聽見的音節數。',
      drillTab: 'shadowing',
      drillLabel: '用影子跟讀校準節奏',
    },
  };
  return { counts, total, topKind, ...prescriptions[topKind] };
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

/** Builds a stage-calibrated timeline, daily 4-skill split, and Mon-Sun study schedule. */
export function buildStudyRoadmap({ currentStage = 'p0', targetStage = 'c2', dailyMinutes = 60, accentTrack = 'both' } = {}) {
  const startIdx = Math.max(0, STAGES.findIndex(item => item.id === currentStage));
  const rawEndIdx = STAGES.findIndex(item => item.id === targetStage);
  const endIdx = rawEndIdx >= startIdx ? rawEndIdx : STAGES.length - 1;
  const from = STAGES[startIdx];
  const to = STAGES[endIdx];
  const minutes = DAILY_MINUTES.includes(dailyMinutes) ? dailyMinutes : 60;
  const accent = ACCENT_TRACKS.find(item => item.id === accentTrack) || ACCENT_TRACKS[0];

  const baseHoursDone = startIdx === 0 ? 0 : STAGES[startIdx - 1].hours;
  const standardHours = Math.max(20, to.hours - baseHoursDone);
  // Traditional Chinese speakers leverage ~60% Han-Viet cognates especially from B1+, saving ~18-22% receptive hours.
  const zhAdjustedHours = Math.max(20, Math.round(standardHours * 0.8 / 10) * 10);
  const hoursPerWeek = (minutes * 7) / 60;
  const weeksMin = Math.max(1, Math.ceil(zhAdjustedHours / hoursPerWeek));
  const weeksMax = Math.max(weeksMin, Math.ceil(standardHours / hoursPerWeek));
  const monthsMin = Number((weeksMin / 4.33).toFixed(1));
  const monthsMax = Number((weeksMax / 4.33).toFixed(1));

  const material = STAGE_MATERIALS[from.id];
  const split = {};
  for (const skill of SKILL_ORDER) {
    split[skill] = Math.max(3, Math.round((minutes * material.ratio[skill]) / 100));
  }

  const accentNote = accent.id === 'both'
    ? (startIdx < 3 ? '先鎖定單一口音說穩，同時聽辨標準六聲調' : '80% 主力口音＋20% 另一腔（北／南交錯）')
    : accent.id === 'north'
      ? '以河內六聲調與 VTV／標準書面為主，維持拼寫零誤差'
      : '以西貢日常口語影片為主，讀寫仍對齊標準越文拼字';

  const site = material.sitePrescriptions;
  const ext = material.externalResources;
  const weekly = [
    {
      day: '週一',
      focus: '主線聽寫＋音韻校準',
      minutes,
      tasks: [
        `到期複習 5–10 分鐘 + 本階段主線「聽」步驟（${from.name}）`,
        `站內搭配：${site[0].label}（${site[0].dosage}）`,
        `外部輸入：${ext[0].title}`,
      ],
    },
    {
      day: '週二',
      focus: '主線精讀＋語塊收藏',
      minutes,
      tasks: [
        `本階段主線「讀」步驟：盲讀做題 → 標記重點語塊 → 收藏至生詞本`,
        `站內搭配：${site[1]?.label || site[0].label}（${site[1]?.dosage || site[0].dosage}）`,
        `口音策略：${accentNote}`,
      ],
    },
    {
      day: '週三',
      focus: '4/3/2 限時口說＋影子跟讀',
      minutes,
      tasks: [
        `本階段主線「說」步驟：先跟讀暖身，再完成三輪縮時錄音與自評`,
        `站內搭配：${site[2]?.label || site[0].label}`,
        `外部強化：${ext[1]?.title || ext[0].title}`,
      ],
    },
    {
      day: '週四',
      focus: '改錯、寫作輸出＋負遷移自檢',
      minutes,
      tasks: [
        `本階段主線「寫」步驟：完成 2 題改錯與寫作任務，對照範文找出語序落差`,
        `複製「批改提示詞」做一次精修，記下 2 個最常犯的華語負遷移錯誤`,
        `外部工具：${ext[2]?.title || ext[0].title}`,
      ],
    },
    {
      day: '週五',
      focus: '高頻詞彙、漢越字根與盲聽加速',
      minutes,
      tasks: [
        `清空間隔複習到期任務與生詞本卡片`,
        `站內搭配：${site[3]?.label || site[1].label}`,
        startIdx >= 3 ? '做 15 分鐘「無字幕盲聽＋1.15×／1.2× 加速重聽」訓練原生語速' : '反覆慢速與原速盲聽本週課文 3 遍，直到不看字也能跟念',
      ],
    },
    {
      day: '週六',
      focus: '大量真實沉浸（狹窄閱讀＋影音）',
      minutes,
      tasks: [
        `集中精讀／精看同一主題的外部真實材料：${ext[ext.length - 1].title}`,
        startIdx >= 3 ? '整理 5 個地道語塊與 3 句越文摘要（不逐字查字典）' : '用越文朗讀今天學到的對話並錄下 1 分鐘語音備份',
      ],
    },
    {
      day: '週日',
      focus: '真人回饋、真實世界驗收與週復盤',
      minutes,
      tasks: [
        `與母語老師或語伴進行對話／交換（可傳送週三下載的錄音與週四作文請求回饋）`,
        `檢核本階段真實世界驗收任務：「${from.exit[0]}」`,
        '下載一次站內進度備份，檢查聽／說／讀／寫四維落差，微調下週比例',
      ],
    },
  ];

  return {
    from, to, dailyMinutes: minutes, accent, standardHours, zhAdjustedHours,
    weeksMin, weeksMax, monthsMin, monthsMax, ratio: material.ratio, split, weekly,
    stagesIncluded: STAGES.slice(startIdx, endIdx + 1),
  };
}

/** Exports the personalized roadmap and curated stage resources as a clean Markdown plan. */
export function exportRoadmapMarkdown(roadmap) {
  const lines = [
    `# 越南語從「${roadmap.from.name}（${roadmap.from.cefr}）」到「${roadmap.to.name}（${roadmap.to.cefr}）」個人學習方案`,
    '',
    `- **每日投入**：${roadmap.dailyMinutes} 分鐘（每週約 ${((roadmap.dailyMinutes * 7) / 60).toFixed(1)} 小時）`,
    `- **口音策略**：${roadmap.accent.name}`,
    `- **規劃估算時數**：華語學習者善用漢越詞約 ${roadmap.zhAdjustedHours.toLocaleString()} 小時；一般標準約 ${roadmap.standardHours.toLocaleString()} 小時（規劃估算，非官方保證）`,
    `- **預估時程**：約 ${roadmap.monthsMin}–${roadmap.monthsMax} 個月（${roadmap.weeksMin}–${roadmap.weeksMax} 週）`,
    '',
    '## 本階段聽・說・讀・寫每日時間分配',
    ...SKILL_ORDER.map(skill => `- **${SKILL_NAMES[skill]}**：${roadmap.ratio[skill]}%（約 ${roadmap.split[skill]} 分鐘／日）`),
    '',
    '## 週一至週日執行課表',
    ...roadmap.weekly.flatMap(day => [`### ${day.day}｜${day.focus}（${day.minutes} 分鐘）`, ...day.tasks.map(task => `- ${task}`), '']),
    '## 各階段學習資料方案與驗收標準',
    ...roadmap.stagesIncluded.flatMap(stage => {
      const mat = STAGE_MATERIALS[stage.id];
      return [
        `### ${stage.cefr}・${stage.name}（目標詞彙約 ${stage.words.toLocaleString()} 詞）`,
        `> ${stage.promise}`,
        `- **核心瓶頸**：${mat.bottleneck}`,
        '- **站內核心模組**：',
        ...mat.sitePrescriptions.map(item => `  - ${item.label}（${item.dosage}）：${item.howToUse}`),
        '- **精選外部資料**：',
        ...mat.externalResources.map(item => `  - [${item.title}](${item.url})（${item.accent}・${item.cost}）：${item.howToUse}`),
        '- **真實世界驗收**：',
        ...stage.exit.map(task => `  - [ ] ${task}`),
        '',
      ];
    }),
  ];
  return lines.join('\n');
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

/** Counts error types across one or more compareText results. */
export function summarizeDiff(results) {
  const counts = emptyErrors();
  for (const item of results || []) {
    for (const token of item?.tokens || []) {
      if (token.kind !== 'ok' && Object.hasOwn(counts, token.kind)) counts[token.kind] += 1;
    }
  }
  const totalErrors = ERROR_KEYS.reduce((sum, key) => sum + counts[key], 0);
  return { ...counts, totalErrors };
}

const edge = pattern => new RegExp(`(?<!\\p{L})(?:${pattern})(?!\\p{L})`, 'iu');
export const LINTS = [
  [edge('là (?:rất|đẹp|mệt|đói|vui|buồn|khỏe|bận|đắt|rẻ|ngon|cao|thấp|nóng|lạnh|tốt|xấu)'), '形容詞當謂語通常不加 là：Tôi rất vui。'],
  [edge('rất \\p{L}+ (?:lắm|quá)'), 'rất 與 lắm／quá 擇一：rất ngon 或 ngon lắm。'],
  [edge('(?:một|hai|ba|bốn|năm|mấy|nhiều) cái người'), '人的量詞不用 cái：một người。'],
  [edge('đều cũng|cũng đều'), 'đều 與 cũng 多半只需要一個。'],
  [edge('không có (?:đi|ăn|làm|học|nói|biết|hiểu|muốn|thích)'), '書面語否定動作用 không 或 chưa，不加 có。'],
  [edge('dị ứng cho'), '「對……過敏」是 dị ứng với。'],
  [edge('theo tôi (?:nghĩ|thấy)'), 'theo tôi 與 tôi nghĩ 擇一。'],
  [edge('(?:rất|khá|quá) phương tiện|phương tiện (?:lắm|quá)'), '漢越假朋友：phương tiện 是「工具（如交通工具）」；「方便」請用 tiện 或 thuận tiện。'],
  [edge('(?:hôm nay|ngày mai|hôm qua) buổi (?:sáng|trưa|chiều|tối)'), '越語時間由小排到大：說 sáng hôm nay（今天早上）、tối hôm qua（昨晚）。'],
  [edge('(?:đài loan|việt nam|nhật bản|mỹ) người'), '修飾語放名詞後面：「台灣人」是 người Đài Loan。'],
  [edge('ngồi (?:xe máy|xe buýt|tàu điện|máy bay)'), '搭乘交通工具用 đi（đi xe máy／đi tàu điện／đi bằng xe buýt），不直譯「坐」。'],
  [edge('đi ở đâu'), '問去向用 đi đâu，問位置用 ở đâu，不合寫成 đi ở đâu。'],
  [edge('(?:không|chưa) bao giờ đã'), '「從來沒有」用 chưa bao giờ，不疊加 đã。'],
  [edge('rất \\p{L}+ nhất|nhất hơn cả'), '最高級（nhất／hơn cả）不與 rất 或另一最高級疊用。'],
  [edge('dù [^.,!?]{1,40}, nhưng'), '書面「即使……仍然……」習慣用 dù … vẫn …，不重複加 nhưng。'],
  [edge('càng (?:tôi|anh|chị|em|bạn|chúng tôi) '), 'càng … càng … 結構中，主語放在第二個 càng 之前（Càng đi xa, tôi càng thấy…）。'],
  [edge('vừa \\p{L}+ và '), '「又……又……」成對使用 vừa … vừa …，不配 và。'],
  [edge('khốn nạn'), '漢越紅燈假朋友：khốn nạn 是重度罵人詞，不是「困難」；「困難」請用 khó khăn。'],
  [edge('bị (?:khen|thưởng|thăng chức|tặng quà)'), '正面待遇或好事用 được（如 được khen、được thăng chức），不用 bị。'],
  [edge('được (?:ốm|bệnh|sốt|ngập|hỏng|mất cắp|phạt tiền)'), '不利遭遇或損壞用 bị（如 bị ốm、bị hỏng、bị ngập），不用 được。'],
  [edge('(?:mười|hai mươi|ba mươi|bốn mươi|năm mươi|sáu mươi|bảy mươi|tám mươi|chín mươi) năm (?:tuổi|nghìn|đồng|phút|mét|ký|phần trăm)'), '15、25、35… 個位數的 5 讀 lăm（mười lăm、hai mươi lăm）；mười năm 是「十年」。'],
  [edge('(?:hai|ba|bốn|năm|sáu|bảy|tám|chín) mươi một'), '21、31、41… 個位數的 1 讀 mốt（hai mươi mốt）。'],
  [edge('uống (?:phở|bún|canh|súp|cháo)'), '喝湯、喝粥、吃湯麵在越語一律用 ăn（ăn phở、ăn canh、ăn cháo），不用 uống。'],
  [edge('này (?:người|nhà|xe|áo|quán|công việc|vấn đề|món|phòng)'), '指示詞 này / kia / đó 放在名詞後面：người này、vấn đề này。'],
  [edge('biểu tình (?:vui|buồn|tươi|lạ|trên mặt|khuôn mặt|của khuôn mặt)'), '漢越假朋友：biểu tình 是「遊行示威抗議」；臉部「表情」請用 biểu cảm。'],
  [edge('(?:tối đa|tối thiểu) nhất'), 'tối đa（最多／上限）與 tối thiểu（最少／下限）本身已是極值，不疊加 nhất。'],
  [edge('(?:cảm ơn|xin lỗi) cho (?:anh|chị|em|bạn|cô|chú|bác|quý)'), 'cảm ơn 與 xin lỗi 直接接對象（cảm ơn anh、xin lỗi chị），不加介詞 cho。'],
  [edge('đang (?:đã|sẽ) '), '時貌副詞 đang（進行）、đã（完成）、sẽ（將來）不直接疊用。'],
];

/** Summarizes a completed 4-axis placement diagnostic into a recommended stage & skill profile. */
export function buildPlacementReport(recommendedStage, answers = []) {
  const axes = {
    listen: { label: '聽力辨識', correct: 0, total: 0 },
    read: { label: '閱讀理解', correct: 0, total: 0 },
    usage: { label: '語法結構', correct: 0, total: 0 },
    pragmatics: { label: '語用與文化', correct: 0, total: 0 },
  };
  for (const ans of answers) {
    const bucket = axes[ans.kind];
    if (!bucket) continue;
    bucket.total += 1;
    if (ans.ok) bucket.correct += 1;
  }
  const list = Object.entries(axes).map(([key, item]) => ({
    key, ...item, rate: item.total ? item.correct / item.total : 0,
  }));
  const weakest = [...list].filter(item => item.total > 0).sort((a, b) => a.rate - b.rate)[0] || null;
  return { stage: Object.hasOwn(STAGE_BY_ID, recommendedStage) ? recommendedStage : 'p0', axes: list, weakest };
}

/** Observable features only. Meaning and naturalness still need a human reader. */
export function reviewWriting(unit, text) {
  const value = text.normalize('NFC');
  const unquoted = value.replace(/[“"][^”"]*[”"]/gu, ' ');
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
    count: list.length,
    accentRatio: letters.length ? marked / letters.length : 0,
    enough,
    accented,
    copied,
    checks,
    hints: LINTS.filter(([pattern]) => pattern.test(unquoted)).map(([, hint]) => hint),
    score: met / (checks.length + 2),
    passed: met === checks.length + 2 && !copied,
  };
}

export function feedbackPrompt(unit, text) {
  const stage = STAGE_BY_ID[unit.stage];
  return `你是越南語母語寫作老師。學生的母語是台灣華語，程度目標為 ${stage.cefr}（${stage.name}）。
單元主題：${unit.title}（${unit.viTitle}）
寫作題目：${unit.write.task}

請用繁體中文回饋：
1. 先用一句話說你讀懂了什麼，確認核心意思有傳達。
2. 列出最多五個最影響理解、語域或母語自然度的問題：原句 → 修改 → 原因。優先檢查：語序是否受華語負遷移、稱謂與語域是否得體、有無漢越假朋友誤用，再看聲調與拼字。
3. 指出兩個寫得自然、值得保留的地方。
4. 提供兩個改寫版本：① 貼近目前程度的順暢版；② 更地道的一階進階母語版，並標出三個最值得整組背起來的母語語塊。
5. 針對我的錯誤出兩題小練習。
不確定母語者是否會這樣說時，請直接說明不確定，並標明北越／南越用法差異。

我的作文：
${text}`;
}

export function speakingFeedbackPrompt(unit) {
  const stage = STAGE_BY_ID[unit.stage];
  return `老師／語伴您好，這是我針對 ${stage.cefr}（${stage.name}）「${unit.title}」的限時口說錄音。
題目：${unit.speak.task}

請您聽完後給我三項回饋：
1. 哪兩個字或句子的聲調、母音（如 ơ/ư/ă/â）或韻尾最影響理解？請給我正確示範。
2. 哪一句聽起來最像中文直譯？母語者會怎麼更自然地說？
3. 稱謂、語氣詞（ạ / nhé / nha）與停頓節奏是否符合情境？`;
}

export const isAppStorageKey = key => typeof key === 'string'
  && (key.startsWith('viet_') || key.startsWith('viet.') || key === 'macropol_lang');

/** Progress lives in one browser, so a long course needs a portable copy across all site modules. */
export function exportProgress(storage) {
  const entries = {};
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (isAppStorageKey(key)) entries[key] = storage.getItem(key);
  }
  return JSON.stringify({ app: 'viet-learning-hub', version: 1, entries }, null, 2);
}

export function readBackup(text) {
  const data = JSON.parse(text);
  const entries = data?.app === 'viet-learning-hub' && data.version === 1
    ? Object.entries(object(data.entries)).filter(([key, value]) => isAppStorageKey(key) && typeof value === 'string') : [];
  if (!entries.length) throw new Error('Not a progress backup');
  return entries;
}
