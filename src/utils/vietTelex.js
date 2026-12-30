// Pure Vietnamese Telex input helper for learners without an OS Vietnamese keyboard.
// Supports vowel shapes (aa, aw, ee, oo, ow, uw, uow), dd -> đ, and tones (s, f, r, x, j, z).

const TONE_MARKS = {
  s: '\u0301', // sắc (銳聲)
  f: '\u0300', // huyền (玄聲)
  r: '\u0309', // hỏi (問聲)
  x: '\u0303', // ngã (跌聲)
  j: '\u0323', // nặng (重聲)
};
const TONE_REGEX = /[\u0300\u0301\u0303\u0309\u0323]/gu;

const BASE_VOWEL_SET = new Set(['a', 'e', 'i', 'o', 'u', 'y']);
const MARKED_BASE_SET = new Set(['ă', 'â', 'ê', 'ô', 'ơ', 'ư']);

const SHAPE_UPGRADE = {
  a: { a: 'â', w: 'ă' },
  e: { e: 'ê' },
  o: { o: 'ô', w: 'ơ' },
  u: { w: 'ư' },
};

const SHAPE_UNDO = {
  â: { a: 'a' },
  ă: { w: 'a' },
  ê: { e: 'e' },
  ô: { o: 'o' },
  ơ: { w: 'o' },
  ư: { w: 'u' },
};

export const VIET_QUICK_CHARS = [
  { label: 'ă', char: 'ă', key: 'aw' },
  { label: 'â', char: 'â', key: 'aa' },
  { label: 'đ', char: 'đ', key: 'dd' },
  { label: 'ê', char: 'ê', key: 'ee' },
  { label: 'ô', char: 'ô', key: 'oo' },
  { label: 'ơ', char: 'ơ', key: 'ow' },
  { label: 'ư', char: 'ư', key: 'uw' },
];

export const VIET_QUICK_TONES = [
  { key: 'z', label: '平', example: 'a', name: '平聲（清除）' },
  { key: 'f', label: '玄 ˋ', example: 'à', name: '玄聲 (f)' },
  { key: 's', label: '銳 ˊ', example: 'á', name: '銳聲 (s)' },
  { key: 'r', label: '問 ̉', example: 'ả', name: '問聲 (r)' },
  { key: 'x', label: '跌 ˜', example: 'ã', name: '跌聲 (x)' },
  { key: 'j', label: '重 .', example: 'ạ', name: '重聲 (j)' },
];

function splitLetterTone(ch) {
  const nfd = ch.normalize('NFD');
  const tone = nfd.match(TONE_REGEX)?.[0] || '';
  const base = nfd.replace(TONE_REGEX, '').normalize('NFC');
  return { base, tone };
}

function combineLetterTone(base, tone) {
  return (base + tone).normalize('NFC');
}

function matchCase(source, target) {
  return source === source.toUpperCase() && source !== source.toLowerCase()
    ? target.toUpperCase()
    : target.toLowerCase();
}

function plainBase(ch) {
  const { base } = splitLetterTone(ch);
  const lower = base.toLowerCase();
  if (lower === 'đ') return 'd';
  return lower.normalize('NFD').replace(/\p{M}/gu, '');
}

function isVowelChar(ch) {
  return BASE_VOWEL_SET.has(plainBase(ch));
}

function findVowelSpan(chars) {
  const indices = [];
  for (let i = 0; i < chars.length; i += 1) {
    if (isVowelChar(chars[i])) indices.push(i);
  }
  if (!indices.length) return [];

  // Handle "qu" onset: u belongs to onset if followed by another vowel.
  const first = indices[0];
  if (
    indices.length >= 2 &&
    first > 0 &&
    plainBase(chars[first - 1]) === 'q' &&
    plainBase(chars[first]) === 'u'
  ) {
    indices.shift();
  }

  // Handle "gi" onset: i belongs to onset if followed by another vowel.
  const nextFirst = indices[0];
  if (
    indices.length >= 2 &&
    nextFirst > 0 &&
    plainBase(chars[nextFirst - 1]) === 'g' &&
    plainBase(chars[nextFirst]) === 'i' &&
    splitLetterTone(chars[nextFirst]).base.toLowerCase() === 'i'
  ) {
    indices.shift();
  }

  return indices;
}

function pickToneTarget(chars, vowelIndices) {
  if (!vowelIndices.length) return -1;
  if (vowelIndices.length === 1) return vowelIndices[0];

  // Check for marked vowels (ă, â, ê, ô, ơ, ư).
  const marked = vowelIndices.filter(idx => MARKED_BASE_SET.has(splitLetterTone(chars[idx]).base.toLowerCase()));
  if (marked.length === 1) return marked[0];
  if (marked.length >= 2) {
    // ươ puts tone on ơ (the second marked vowel).
    return marked[1];
  }

  if (vowelIndices.length >= 3) return vowelIndices[1];

  // Exactly 2 plain vowels: check if followed by a coda consonant.
  const lastVowel = vowelIndices[vowelIndices.length - 1];
  const hasCoda = lastVowel < chars.length - 1;
  if (hasCoda) return vowelIndices[1];
  return vowelIndices[0];
}

function extractWordTone(chars) {
  for (const ch of chars) {
    const { tone } = splitLetterTone(ch);
    if (tone) return tone;
  }
  return '';
}

function stripWordTone(chars) {
  return chars.map(ch => splitLetterTone(ch).base);
}

/**
 * Applies a Telex tone key (s, f, r, x, j, z) to a single Vietnamese word.
 * Returns null if the word has no vowels or tone cannot be applied.
 */
export function applyToneToWord(word, toneKey) {
  const key = String(toneKey || '').toLowerCase();
  if (key !== 'z' && !Object.hasOwn(TONE_MARKS, key)) return null;
  const chars = [...word.normalize('NFC')];
  const vowelIndices = findVowelSpan(chars);
  if (!vowelIndices.length) return null;

  const existingTone = extractWordTone(chars);
  const cleaned = stripWordTone(chars);

  if (key === 'z') {
    return existingTone ? cleaned.join('') : null;
  }

  const wantedTone = TONE_MARKS[key];
  if (existingTone === wantedTone) {
    // Pressing the same tone key again un-applies the tone (escape).
    return cleaned.join('') + toneKey;
  }

  const targetIndex = pickToneTarget(cleaned, vowelIndices);
  if (targetIndex < 0) return null;
  cleaned[targetIndex] = combineLetterTone(cleaned[targetIndex], wantedTone);
  return cleaned.join('');
}

function applyShapeKey(word, rawKey) {
  const key = rawKey.toLowerCase();
  const chars = [...word.normalize('NFC')];
  if (!chars.length) return null;

  // dd -> đ (and đ + d -> dd)
  if (key === 'd') {
    const first = chars[0];
    if (first === 'd' || first === 'D') {
      // Only trigger when typing at the start (d + d) or anywhere right after d.
      const lastIdx = chars.length - 1;
      if (chars[lastIdx].toLowerCase() === 'd' && lastIdx === 0) {
        chars[0] = matchCase(chars[0], 'đ');
        return chars.join('');
      }
      // Allow deferred dd anywhere in the syllable if initial is d (e.g. dan + d -> đan)
      if (chars.length > 1 && chars[0].toLowerCase() === 'd') {
        chars[0] = matchCase(chars[0], 'đ');
        return chars.join('');
      }
    }
    if (first === 'đ' || first === 'Đ') {
      chars[0] = matchCase(first, 'd');
      return chars.join('') + rawKey;
    }
    return null;
  }

  // Special uo + w -> ươ (e.g. nguowif -> người, duowcj -> được)
  if (key === 'w') {
    for (let i = 0; i < chars.length - 1; i += 1) {
      const a = splitLetterTone(chars[i]);
      const b = splitLetterTone(chars[i + 1]);
      if ((a.base.toLowerCase() === 'u' || a.base.toLowerCase() === 'ư') && b.base.toLowerCase() === 'o') {
        // Avoid converting "qu" onset u (e.g. quow -> quơ, NOT qươ)
        const isQu = i > 0 && plainBase(chars[i - 1]) === 'q' && a.base.toLowerCase() === 'u';
        if (!isQu) {
          chars[i] = combineLetterTone(matchCase(a.base, 'ư'), a.tone);
        }
        chars[i + 1] = combineLetterTone(matchCase(b.base, 'ơ'), b.tone);
        // Re-balance tone if a tone was on u; ươ carries tone on ơ.
        const tone = extractWordTone(chars);
        if (tone) {
          const cleaned = stripWordTone(chars);
          const span = findVowelSpan(cleaned);
          const idx = pickToneTarget(cleaned, span);
          if (idx >= 0) cleaned[idx] = combineLetterTone(cleaned[idx], tone);
          return cleaned.join('');
        }
        return chars.join('');
      }
    }
  }

  // Scan from right to left for matching vowel to upgrade or undo.
  for (let i = chars.length - 1; i >= 0; i -= 1) {
    const { base, tone } = splitLetterTone(chars[i]);
    const lower = base.toLowerCase();

    if (SHAPE_UNDO[lower]?.[key]) {
      const reverted = matchCase(base, SHAPE_UNDO[lower][key]);
      chars[i] = combineLetterTone(reverted, tone);
      return chars.join('') + rawKey;
    }

    if (SHAPE_UPGRADE[lower]?.[key]) {
      // Do not turn "u" in "qu" into "ư" unless no other target exists.
      if (lower === 'u' && key === 'w' && i > 0 && plainBase(chars[i - 1]) === 'q') continue;
      const upgraded = matchCase(base, SHAPE_UPGRADE[lower][key]);
      chars[i] = combineLetterTone(upgraded, tone);
      // Re-position tone if word already has a tone (e.g. tiengs -> tiếng when ee typed later)
      const existingTone = extractWordTone(chars);
      if (existingTone) {
        const cleaned = stripWordTone(chars);
        const span = findVowelSpan(cleaned);
        const idx = pickToneTarget(cleaned, span);
        if (idx >= 0) cleaned[idx] = combineLetterTone(cleaned[idx], existingTone);
        return cleaned.join('');
      }
      return chars.join('');
    }
  }

  return null;
}

/**
 * Processes a single character typed into `previousValue` when Telex mode is enabled.
 * Designed for controlled React inputs: call when `nextValue` adds exactly 1 ASCII letter
 * at the end of a word (works both at end-of-string and mid-string caret positions).
 */
export function applyTelexInput(previousValue, nextValue) {
  const prev = String(previousValue ?? '');
  const next = String(nextValue ?? '');
  if (next.length !== prev.length + 1) return next;

  // Locate single inserted character index.
  let diffAt = 0;
  while (diffAt < prev.length && prev[diffAt] === next[diffAt]) diffAt += 1;
  if (prev.slice(diffAt) !== next.slice(diffAt + 1)) return next;

  const typed = next[diffAt];
  if (!/^[a-zA-Z]$/.test(typed)) return next;

  const before = prev.slice(0, diffAt);
  const after = prev.slice(diffAt);
  const wordMatch = before.match(/[\p{L}]+$/u);
  if (!wordMatch) return next;

  const word = wordMatch[0];
  const prefix = before.slice(0, before.length - word.length);
  const lower = typed.toLowerCase();

  let transformed = null;
  if (['a', 'e', 'o', 'w', 'd'].includes(lower)) {
    transformed = applyShapeKey(word, typed);
  } else if (['s', 'f', 'r', 'x', 'j', 'z'].includes(lower)) {
    transformed = applyToneToWord(word, typed);
  }

  return transformed !== null ? prefix + transformed + after : next;
}

/**
 * Applies a quick toolbar tone button (z/f/s/r/x/j) to the last Vietnamese word in `text`.
 */
export function applyToneToEnd(text, toneKey) {
  const value = String(text ?? '');
  const match = value.match(/([\p{L}]+)([^\p{L}]*)$/u);
  if (!match) return value;
  const [, word, trailing] = match;
  const prefix = value.slice(0, value.length - word.length - trailing.length);
  const key = String(toneKey || '').toLowerCase();
  if (key === 'z') {
    const cleaned = stripWordTone([...word.normalize('NFC')]).join('');
    return prefix + cleaned + trailing;
  }
  const chars = [...word.normalize('NFC')];
  const vowelIndices = findVowelSpan(chars);
  if (!vowelIndices.length) return value;
  const cleaned = stripWordTone(chars);
  const target = pickToneTarget(cleaned, vowelIndices);
  if (target < 0 || !TONE_MARKS[key]) return value;
  cleaned[target] = combineLetterTone(cleaned[target], TONE_MARKS[key]);
  return prefix + cleaned.join('') + trailing;
}

export const TELEX_STORAGE_KEY = 'viet_telex_enabled';
const telexListeners = new Set();

export function isTelexEnabled() {
  try {
    return globalThis.localStorage?.getItem(TELEX_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setTelexEnabled(enabled) {
  const next = Boolean(enabled);
  try {
    globalThis.localStorage?.setItem(TELEX_STORAGE_KEY, String(next));
  } catch { /* Private browsing fallback. */ }
  telexListeners.forEach(fn => {
    try { fn(next); } catch { /* Ignore subscriber error. */ }
  });
  return next;
}

export function subscribeTelex(listener) {
  telexListeners.add(listener);
  return () => telexListeners.delete(listener);
}

export function applyTelexIfEnabled(previousValue, nextValue) {
  return isTelexEnabled() ? applyTelexInput(previousValue, nextValue) : String(nextValue ?? '');
}

