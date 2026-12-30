import React, { useState } from 'react';
import { Sprout, Volume2 } from 'lucide-react';
import { audioEngine } from '../services/audioEngine';
import { TONES, toneOf, removeTones, removeAllMarks } from '../services/flashcardScheduler';
import { applyTelexIfEnabled } from '../utils/vietTelex.js';
import './RecallLab.css';

const normalize = s => s.normalize('NFC').trim().toLowerCase();
const signs = { ngang:'無調號', huyen:'◌̀', sac:'◌́', hoi:'◌̉', nga:'◌̃', nang:'◌̣' };
const toneLabel = id => TONES[id].zh+' '+signs[id];
const read = key => { try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; } };

export function explain(input, word, spelling) {
  const target = toneOf(word);
  if (!spelling) return '你選了'+toneLabel(input)+'。'+word+' 要用'+toneLabel(target)+'。';
  const a=normalize(input), b=normalize(word);
  if(removeTones(a)===removeTones(b) && toneOf(a)!==target)
    return '字母對了。你寫的是'+toneLabel(toneOf(a))+'，這裡要用'+toneLabel(target)+'。';
  if(removeAllMarks(a)===removeAllMarks(b))
    return '比較字母和符號的位置。去掉聲調後，你寫的是 '+removeTones(a)+'，教材用 '+removeTones(b)+'。';
  return '這題練習原句的拼法。你寫了「'+input+'」，請對照「'+word+'」再讀一次。';
}

function Round({rows,unit,accent}) {
  const key='viet.recall.offset.'+unit;
  const size=Math.min(5,rows.length);
  const [start,setStart]=useState(()=>Math.abs(Math.trunc(read(key)))%rows.length);
  const batch=offset=>Array.from({length:size},(_,i)=>(offset+i)%rows.length);
  const [queue,setQueue]=useState(()=>batch(start));
  const [spelling,setSpelling]=useState(false);
  const [typed,setTyped]=useState('');
  const [result,setResult]=useState(null);
  const [hint,setHint]=useState(false);
  const [misses,setMisses]=useState(0);
  const nextStart=(start+size)%rows.length;
  function clear(){setTyped('');setResult(null);setHint(false);}
  if(!queue.length) return <div className="rl-body">
    <strong role="status">完成 {size} 題！{misses ? '剛才卡住的地方也都答對了。' : '試著不看文字，把最後一句說出來。'}</strong>
    <button className="rl-go" onClick={()=>{setStart(nextStart);setQueue(batch(nextStart));setMisses(0);}}>
      {size===rows.length?'再練一次':'下一組'}</button>
  </div>;
  const q=rows[queue[0]], line=q.left+q.word+q.right;
  function check(value){
    if(result || !value.trim()) return;
    const ok=spelling ? normalize(value)===normalize(q.word) : value===toneOf(q.word);
    setResult({ok,value});
    if(!ok) setMisses(n=>n+1);
  }
  function advance(){
    const [current,...rest]=queue;
    if(!result.ok) rest.splice(Math.min(2,rest.length),0,current);
    if(!rest.length) try { localStorage.setItem(key,String(nextStart)); } catch { /* private browsing */ }
    setQueue(rest);clear();
  }
  return <div className="rl-body">
    <div className="rl-bar">
      <label>練習方式 <select disabled={!!result} value={spelling?'spell':'tone'} onChange={e=>{setSpelling(e.target.value==='spell');clear();}}>
        <option value="tone">入門 · 聽音辨調</option><option value="spell">進階 · 補寫音節</option>
      </select></label>
      <span>本組答對 {size-queue.length} / {size}　共 {rows.length} 題</span>
    </div>
    <progress value={size-queue.length} max={size} aria-label="本組已答對"/>
    <p>{q.zh}</p>
    <div className="rl-line" lang="vi">{q.left}<mark>{result?q.word:(!spelling||hint)?removeTones(q.word):'＿＿'}</mark>{q.right}</div>
    <div className="rl-bar">
      <button onClick={()=>audioEngine.speak(line,{accent,key:'recall_'+unit+'_'+queue[0]})}><Volume2 size={18}/> 聽原句</button>
      {spelling&&!result&&!hint&&<button onClick={()=>setHint(true)}>提示字母</button>}
    </div>
    {!result && (spelling ? <form onSubmit={e=>{e.preventDefault();check(typed);}}>
      <input aria-label="補寫一個越文音節，含聲調" placeholder="填入一個音節，支援 Telex 聲調" lang="vi" autoComplete="off" spellCheck={false} value={typed} onChange={e=>{const raw=e.target.value;setTyped(prev=>applyTelexIfEnabled(prev,raw));}}/>
      <button className="rl-go" disabled={!typed.trim()}>核對</button>
    </form> : <><small>標記處已隱藏聲調。聽原句，選出這個音節的聲調。</small>
      <div className="rl-tones">{Object.keys(signs).map(id=><button key={id} onClick={()=>check(id)}>{toneLabel(id)}</button>)}</div></>)}
    {result && <><div role="status" className="rl-note">
      <strong>{result.ok?'答對了':'再聽一次，稍後重練'} · {q.word}（{toneLabel(toneOf(q.word))}）</strong>
      {!result.ok&&<p>{explain(result.value,q.word,spelling)}</p>}
      <p>{q.why}</p>
    </div><button className="rl-go" onClick={advance}>{queue.length===1?(result.ok?'看成果':'再試一次'):'下一題'}</button></>}
  </div>;
}

export default function RecallLab({unit,accent}){
  const [rows,setRows]=useState(null);
  const [error,setError]=useState(false);
  async function load(){
    setError(false);
    try { setRows((await import('../data/recallBank.json')).default[unit]); }
    catch { setError(true); }
  }
  return <details className="rl" onToggle={e=>{if(e.currentTarget.open&&!rows)load();}}>
    <summary><Sprout size={19} aria-hidden="true"/> 隨堂小練習 <small>聽聲調・練拼寫</small></summary>
    {rows?<Round rows={rows} unit={unit} accent={accent}/>:error?<button onClick={load}>載入失敗，重試</button>:<p role="status">載入練習中…</p>}
  </details>;
}
