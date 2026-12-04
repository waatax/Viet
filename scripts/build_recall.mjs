import fs from 'node:fs';
import assert from 'node:assert/strict';
import m from './content_fixture.mjs';
import { QUEST_UNITS } from '../src/data/questCurriculumData.js';
import { LISTENING_LESSONS } from '../src/data/listeningLessons.js';
import { VIETNAMESE_SONGS } from '../src/data/vietnameseSongs.js';
import { conversationCapsules } from '../src/data/conversationCapsules.js';

// Frozen at 08450ee1. Count a new retrieval prompt once across levels and retries.
const baseline = {path:14,quest:264,topics:77,macropol:25,fasttrack:42,business:13,
  emergency:24,alphabet:6,tonegame:36,pronoun:9,phrases:891,conversation:24,
  flashcards:9941,grammar:23,sentence:891,quiz:33,shadowing:923,hanviet:74,
  shopping:14,accent:27,science:16,listen:48,songs:24,dialogvideo:78,ultra:21};
const banks = Object.fromEntries(Object.keys(baseline).map(k=>[k,[]]));
const seen = new Set();
function add(k,zh,line,why){
  if(!zh || !why || !line || /[\[\]]{2}|undefined/.test(line+why)) return;
  const match=line.match(/^([^\[\]]*)\[([\p{L}]+)\]([^\[\]]*)$/u);
  if(!match || !/\p{Script=Han}/u.test(zh)) return;
  const [,left,word,right]=match;
  const key=(left+word+right).toLowerCase().replace(/[^\p{L}]/gu,'');
  if(seen.has(key)) return;
  seen.add(key);
  banks[k].push({zh,left,word,right,why});
}
for(const row of fs.readFileSync('scripts/recall-lessons.txt','utf8').trim().split(/\r?\n/)) add(...row.split('|'));
const original=Object.fromEntries(Object.entries(banks).map(([k,v])=>[k,v.length]));
const candidates={};
function offer(k,line,zh,why,focus=line){
  if(!line || !focus || /[()[\]/=…]|\p{Script=Han}/u.test(line) || line.length>115) return;
  const words=[...line.matchAll(/\p{L}+/gu)].filter(w=>focus.toLowerCase().split(/\s+/).includes(w[0].toLowerCase()) || focus===line);
  const pick=words.sort((a,b)=>score(b[0])-score(a[0]))[0];
  if(!pick) return;
  const i=pick.index;
  (candidates[k]??=[]).push([zh,line.slice(0,i)+'['+pick[0]+']'+line.slice(i+pick[0].length),why]);
}
function score(w){return Math.min(5,w.length)+(/[^\x00-\x7F]/.test(w)?2:0)}
for(const [k,rows] of Object.entries({
  phrases:m.practicalPhrases,sentence:m.practicalPhrases,shadowing:m.ALL_SHADOWING_PHRASES,
  topics:m.SITUATIONAL_TOPICS.flatMap(t=>t.flashcardDeck||[]),
  fasttrack:m.FAST_TRACK_DAYS.flatMap(t=>t.phrases)
})) for(const p of rows) offer(k,p.viet,p.zh,p.usageZh||p.situationZh||p.hintZh||p.category);
for(const p of m.macroVocabularyGlossary) offer('macropol',p.viet,p.meaning,p.sample);
for(const p of m.hanVietRoots) for(const c of p.compounds) offer('hanviet',c.viet,c.zh,p.root+' · '+p.meaningZh);
for(const p of m.accentDifferences.wordComparisonMatrix) offer('accent',p.south,'南部常用說法 · '+p.meaningZh,'北部常見 '+p.north);
for(const p of m.REAL_WORDS) offer('tonegame',p.word,p.hint.match(/\(([^·)]+)/)?.[1],p.hint);
for(const p of m.VOCABULARY) if(p.verified && p.exampleKind==='sentence')
  offer('flashcards',p.example,p.exampleZh,p.viet+' · '+p.zh,p.viet);
for(const p of LISTENING_LESSONS) for(const l of p.lines) offer('listen',l.viet,l.zh,p.rule);
for(const p of VIETNAMESE_SONGS) for(const l of p.keyVocab) offer('songs',l.vi,l.zh,l.note);
for(const p of conversationCapsules) for(const [vi,zh] of p[7]) offer('conversation',vi,zh,p[4]);
for(const u of QUEST_UNITS) for(const n of u.nodes) for(const q of n.questions)
  if(q.type==='choice' && typeof q.answer==='string') offer('quest',q.answer,q.prompt,q.why);
const videos=JSON.parse(fs.readFileSync('src/data/dialogueVideoCatalog.json')).videos;
for(const v of videos) for(const s of v.sections||[]) if(s.preview)
  offer('dialogvideo',s.preview,'影片跟讀 · '+s.titleZh,'回到「'+v.titleZh+'」，聽完這一段再接下一句。');
const report=[];
for(const [k,n] of Object.entries(baseline)){
  const rows=candidates[k]||[];
  const target=Math.ceil(n/10)+original[k];
  // Spread practice across the source, including later lessons.
  const stride=Math.max(1,Math.floor(rows.length/target));
  for(let offset=0;offset<stride;offset++)
    for(let i=offset;i<rows.length && banks[k].length<target;i+=stride) add(k,...rows[i]);
  const total=banks[k].length;
  assert.ok(original[k]>0 && total*10>=n,k+' below target: '+total);
  report.push({unit:k,baseline:n,authored:original[k],derived:total-original[k],total});
}
console.table(report);
const path='src/data/recallBank.json';
const output='{\n'+Object.entries(banks).map(([k,v])=>JSON.stringify(k)+': [\n'+v.map(x=>JSON.stringify(x)).join(',\n')+'\n]').join(',\n')+'\n}\n';
if(process.argv.includes('--check')) assert.ok(fs.readFileSync(path,'utf8').replace(/\r\n/g,'\n')===output,'Regenerate recall bank');
else fs.writeFileSync(path,output);
