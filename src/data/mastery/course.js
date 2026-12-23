import { foundationSource } from './foundation.js';
import { independentSource } from './independent.js';
import { advancedSource } from './advanced.js';
import { UNIT_META } from './stages.js';

const split = text => text.split(' | ').map(part => part.trim());
const boundary = pattern => new RegExp(pattern.startsWith('[') ? pattern : `(?<!\\p{L})(?:${pattern})(?!\\p{L})`, 'iu');

function parse(source) {
  const units = [];
  let unit;
  for (const raw of source.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('# ')) {
      const [id, title, viTitle, voice] = line.slice(2).split('|');
      unit = { id, title, viTitle, voice, stage: UNIT_META[id]?.stage, lines: [], chunks: [], focus: { title: '', points: [] }, questions: [], checks: [], fixes: [] };
      units.push(unit);
      continue;
    }
    const mark = line[0];
    const body = line.slice(1).trim();
    if (mark === '=') {
      const dictate = line[1] === '*';
      const [text, zh] = split(line.slice(dictate ? 2 : 1).trim());
      const speaker = /^([AB]): /u.exec(text)?.[1] || null;
      unit.lines.push({ vi: speaker ? text.slice(3) : text, zh, speaker, dictate });
    } else if (mark === '+') {
      const [vi, zh, note = ''] = `${body} `.split('|').map(part => part.trim());
      unit.chunks.push({ vi, zh, note });
    } else if (mark === '!') unit.focus.title = body;
    else if (mark === '-') unit.focus.points.push(body);
    else if (mark === '?') {
      const [prompt, correct, second, third, why] = split(body);
      const shift = (unit.questions.length + units.length) % 3;
      const options = [correct, second, third];
      unit.questions.push({ prompt, options: [...options.slice(shift), ...options.slice(0, shift)], answer: correct, why });
    } else if (mark === '>') {
      const [task, cues] = split(body);
      unit.speak = { task, cues: cues.split(' / ') };
    } else if (mark === '<') {
      const [task, minWords, model, modelZh] = split(body);
      unit.write = { task, minWords: Number(minWords), model, modelZh };
    } else if (mark === '~') {
      const at = body.indexOf(' | ');
      unit.checks.push({ label: body.slice(0, at), test: boundary(body.slice(at + 3).trim()) });
    } else if (mark === 'x') {
      const [wrong, right, why] = split(body);
      unit.fixes.push({ wrong, right, why });
    } else throw new Error(`Unknown course line: ${line}`);
  }
  return units;
}

export const COURSE_UNITS = [foundationSource, independentSource, advancedSource].flatMap(parse);
export const COURSE_BY_ID = Object.fromEntries(COURSE_UNITS.map(unit => [unit.id, unit]));

/** Chunks that can be typed or recorded on their own, without a gap or an alternative. */
export const isPlainChunk = chunk => !/[…/()→]/u.test(chunk.vi);

/** Which synthetic voice reads a line: f = female, m = male. */
export function lineVoice(unit, line) {
  if (unit.voice === 'd') return line.speaker === 'A' ? 'f' : 'm';
  if (unit.voice === 'e') return line.speaker === 'A' ? 'm' : 'f';
  return unit.voice;
}
