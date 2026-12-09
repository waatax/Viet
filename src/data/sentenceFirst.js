import { dailySource } from './sentenceFirstDaily.js';
import { coreSource } from './sentenceFirstCore.js';
import { sentenceMeanings } from './sentenceFirstMeanings.js';

export const SENTENCE_VERSION = 1;
const splitGlosses = text => text.split(/\s*\/\s*/u).map(chunk => {
  const [vi, zh] = chunk.split('~');
  return { vi, zh };
});

export const SENTENCE_CATEGORIES = [];
export const DAILY_SENTENCES = [];
const coreRows = coreSource.split('\n').map(line => line.split('|').map(field => field.trim()));
const coreModels = new Map(coreRows.map(([id, model]) => [model, 'CORE-' + id]));

let category;
for (const line of dailySource.split('\n')) {
  if (line.startsWith('#')) {
    const [id, title] = line.slice(1).split('|');
    category = { id, title };
    SENTENCE_CATEGORIES.push(category);
    continue;
  }
  const [number, segmented, grammar, note, formal] = line.split('|');
  const chunks = splitGlosses(segmented);
  const vi = chunks.map(chunk => chunk.vi).join(' ');
  const order = Number(number);
  const position = (order - 1) % 20;
  DAILY_SENTENCES.push({
    id: 'DAILY-' + number,
    version: SENTENCE_VERSION,
    language: 'vi',
    source: 'Viet Learning Hub · 原創越南語教材',
    category: category.id,
    context: category.title,
    order,
    level: position < 6 ? 1 : position < 15 ? 2 : 3,
    vi,
    zh: sentenceMeanings[order - 1],
    formal: formal || null,
    informal: vi,
    pronunciation: 'vi-VN',
    chunks,
    grammar,
    note: note || null,
    coreId: coreModels.get(number) || null,
  });
}

export const DAILY_BY_ID = Object.fromEntries(DAILY_SENTENCES.map(item => [item.id, item]));
export const CORE_SENTENCES = coreRows.map(([number, dailyNumber, pattern, note, examples]) => {
  const daily = DAILY_BY_ID['DAILY-' + dailyNumber];
  return {
    ...daily,
    id: 'CORE-' + number,
    dailyId: daily.id,
    order: Number(number),
    level: 1,
    pattern,
    coreNote: note,
    examples: splitGlosses(examples),
    relatedIds: [daily.id],
  };
});
export const CORE_BY_ID = Object.fromEntries(CORE_SENTENCES.map(item => [item.id, item]));
export const SENTENCE_BY_ID = { ...DAILY_BY_ID, ...CORE_BY_ID };

const subjects = [
  ['Em', '我（對年長者）'], ['Mình', '我（對同輩）'], ['Tôi', '我（較正式）'],
  ['Anh', '您（對年長男性）'], ['Chị', '您（對年長女性）'],
  ['Tụi em', '我們（對年長者）'], ['Tụi mình', '我們（含對方）'], ['Chúng tôi', '我們（不含對方）'],
];
const activities = [
  ['đi bộ', '散步'], ['tập yoga', '練瑜伽'], ['bơi', '游泳'], ['chơi cầu lông', '打羽球'],
  ['đạp xe', '騎腳踏車'], ['chơi bóng đá', '踢足球'], ['đi siêu thị', '去超市'],
  ['ra công viên', '到公園'], ['đi ăn ngoài', '外出吃飯'], ['đi xem phim', '去看電影'],
];
const times = [
  ['sáng mai', '明早'], ['chiều mai', '明天下午'], ['tối nay', '今晚'],
  ['cuối tuần này', '這個週末'], ['vào thứ Hai', '星期一'],
];
const forms = [['affirmative', '肯定'], ['negative', '否定'], ['question', '疑問']];

export const SENTENCE_PATTERNS = [
  {
    id: 'PATTERN-001', coreId: 'CORE-019', title: '想做什麼', verb: 'muốn', negative: 'không muốn',
    meaning: ['想', '不想', '想'], note: 'muốn 接動詞。疑問句用 có muốn … không；否定把 không 放在 muốn 前。',
  },
  {
    id: 'PATTERN-002', coreId: 'CORE-023', title: '安排活動', verb: 'sẽ', negative: 'sẽ không',
    meaning: ['會', '不會', '會'], note: 'sẽ không 表未來不做；詢問未來安排時常直接說 có + 動作 + 時間 + không。',
  },
  {
    id: 'PATTERN-003', coreId: 'CORE-010', title: '能否參加', verb: 'có thể', negative: 'không thể',
    meaning: ['能', '無法', '能'], note: '這裡的 có thể 表可行性。提問用 có thể … không，否定用 không thể。',
  },
  {
    id: 'PATTERN-004', coreId: 'CORE-016', title: '數量與付款', note: '數詞放在量詞前。問總額可用 hết bao nhiêu tiền；ngàn 是南部常見的「千」。',
  },
].map(item => ({ ...item, version: SENTENCE_VERSION, language: 'vi', source: 'Viet Learning Hub · 原創越南語教材' }));

const quantities = [['một', '一'], ['hai', '二'], ['ba', '三'], ['bốn', '四'], ['năm', '五']];
const products = [['chai nước', '瓶水'], ['cái bánh mì', '個越式三明治'], ['ký xoài', '公斤芒果'], ['hộp bánh', '盒點心'], ['ly trà đá', '杯冰茶']];
const amounts = [['hai mươi ngàn', '兩萬'], ['năm mươi ngàn', '五萬'], ['một trăm ngàn', '十萬'], ['hai trăm ngàn', '二十萬']];
const amountForms = [['order', '購買'], ['quote', '報價'], ['price', '詢價']];
export function patternSlots(pattern) {
  return pattern.id === 'PATTERN-004'
    ? [['數量', quantities], ['商品', products], ['金額', amounts], ['語氣', amountForms]]
    : [['人稱', subjects], ['動作', activities], ['時間', times], ['語氣', forms]];
}

export function renderPattern(pattern, indices) {
  const [first, second, third, form] = patternSlots(pattern).map(([, options], i) => options[indices[i]]);
  let vi, zh, blank, transformation;
  if (pattern.id === 'PATTERN-004') {
    const product = first[0] + ' ' + second[0];
    const meaning = first[1] + second[1];
    const capital = product[0].toUpperCase() + product.slice(1);
    vi = [`Em lấy ${product}`, `${capital} hết ${third[0]} đồng`, `${capital} hết bao nhiêu tiền`][indices[3]];
    zh = [`我要${meaning}`, `${meaning}共${third[1]}越南盾`, `${meaning}總共多少錢？`][indices[3]];
    blank = { text: vi.replace(indices[3] === 0 ? product : capital, '＿＿'), answer: indices[3] === 0 ? product : capital };
    transformation = '換成「詢價」語氣，問同一份商品的總價。';
  } else {
    const [who, person] = first;
    const [action, actionZh] = second;
    const [when, whenZh] = third;
    const actionWithTime = `${action} ${when}`;
    const questionVerb = pattern.verb === 'sẽ' ? 'có' : pattern.verb === 'có thể' ? 'có thể' : 'có muốn';
    vi = [
      `${who} ${pattern.verb} ${actionWithTime}`, `${who} ${pattern.negative} ${actionWithTime}`,
      `${who} ${questionVerb} ${actionWithTime} không`,
    ][indices[3]];
    zh = `${person}${whenZh}${pattern.meaning[indices[3]]}${actionZh}${form[0] === 'question' ? '嗎？' : ''}`;
    blank = { text: vi.replace(action, '＿＿'), answer: action };
    transformation = '保持人稱、活動和時間，把句子換成疑問句。';
  }
  return { vi, zh, blank, transformation, isQuestion: ['price', 'question'].includes(form[0]) };
}

