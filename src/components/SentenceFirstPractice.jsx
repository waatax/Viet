import React, { useEffect, useRef, useState } from 'react';
import { Mic, RotateCcw, Square, Volume2 } from 'lucide-react';
import { DAILY_SENTENCES } from '../data/sentenceFirst.js';
import modelAudio from '../data/sentenceFirstAudio.json';
import { previewIntervals, RATINGS } from '../services/flashcardScheduler.js';
import { audioEngine } from '../services/audioEngine';
import { sentenceMatches } from '../services/sentenceFirstProgress.js';
import { applyTelexIfEnabled } from '../utils/vietTelex.js';

export function SentenceAudio({ text, accent, rate = 1, onUnavailable }) {
  const [status, setStatus] = useState('');
  const timer = useRef(null);
  const current = useRef(null);
  const key = React.useId();
  useEffect(() => {
    const clear = () => {
      clearTimeout(timer.current);
      current.current = null;
      setStatus('');
    };
    const unsubscribe = audioEngine.subscribe(state => {
      if (current.current && state.isPlaying && state.activeKey !== key) clear();
    });
    const unsubscribeStop = audioEngine.onStop(() => { if (current.current) clear(); });
    return () => {
      unsubscribe();
      unsubscribeStop();
      if (current.current) audioEngine.stop();
      clearTimeout(timer.current);
    };
  }, [key]);
  const start = speed => {
    clearTimeout(timer.current);
    current.current = null;
    audioEngine.stop();
    const token = Symbol();
    current.current = token;
    setStatus('正在播放');
    const finish = error => {
      if (current.current !== token) return;
      clearTimeout(timer.current);
      current.current = null;
      setStatus(error ? '此裝置暫時無法播放這句越語。' : '');
      if (error) onUnavailable?.();
    };
    timer.current = setTimeout(() => {
      finish(true);
      audioEngine.stop();
    }, 18000);
    audioEngine.speak(text, { key, accent, rate: speed, localFile: modelAudio[text], onEnd: () => finish(false), onError: () => finish(true) });
  };
  return <div className="sf-audio">
    <div className="sf-actions">
      <button type="button" onClick={() => start(rate)}><Volume2 size={17} aria-hidden="true" />播放</button>
      <button type="button" onClick={() => start(0.72)}>慢速</button>
      <button type="button" onClick={() => {
        current.current = null;
        clearTimeout(timer.current);
        setStatus('');
        audioEngine.stop();
      }} disabled={status !== '正在播放'}><Square size={14} aria-hidden="true" />停止</button>
    </div>
    <div role="status" className="sf-status">{status}</div>
  </div>;
}

export function SentenceMic({ onResult }) {
  const [status, setStatus] = useState('');
  const [active, setActive] = useState(false);
  const running = useRef(null);
  const SpeechRecognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  useEffect(() => () => {
    const recognizer = running.current;
    if (recognizer) {
      recognizer.onend = recognizer.onerror = recognizer.onresult = null;
      recognizer.abort();
    }
  }, []);
  function listen() {
    if (running.current) {
      running.current.stop();
      return;
    }
    audioEngine.stop();
    let recognizer;
    try {
      recognizer = new SpeechRecognition();
    } catch {
      setStatus('此裝置無法使用語音辨識，可改用文字對照。');
      return;
    }
    running.current = recognizer;
    recognizer.lang = 'vi-VN';
    recognizer.continuous = false;
    recognizer.interimResults = false;
    recognizer.onresult = event => {
      const transcript = event.results[0]?.[0]?.transcript?.trim();
      if (transcript) {
        onResult(transcript);
        setStatus('已填入辨識文字，可送出對照。');
      }
    };
    recognizer.onerror = () => setStatus('無法辨識。可以重試、輸入文字，或說完後看參考句自行對照。');
    recognizer.onend = () => {
      running.current = null;
      setActive(false);
      setStatus(previous => previous === '正在聆聽…' ? '沒有辨識到語音，可以再試一次。' : previous);
    };
    try {
      recognizer.start();
      setActive(true);
      setStatus('正在聆聽…');
    } catch {
      running.current = null;
      setStatus('麥克風無法啟動，可改用文字對照。');
    }
  }
  return <div className="sf-mic">
    {SpeechRecognition && <button type="button" onClick={listen}><Mic size={17} aria-hidden="true" />{active ? '結束辨識' : '開始語音辨識'}</button>}
    <p className="sf-note">{SpeechRecognition
      ? '辨識由瀏覽器提供，語音可能由瀏覽器服務處理。回饋依辨識文字比對。'
      : '此瀏覽器沒有語音辨識。先說出答案，再自行對照或輸入文字。'}</p>
    <div role="status" className="sf-status">{status}</div>
  </div>;
}

function makeOptions(item, attempt) {
  const candidates = DAILY_SENTENCES.filter(other => other.category === item.category && other.vi !== item.vi && other.zh !== item.zh);
  const choices = [item, ...Array.from({ length: 3 }, (_, index) => candidates[(item.order * 7 + attempt * 3 + index * 5) % candidates.length])];
  const offset = (item.order + attempt) % choices.length;
  return choices.slice(offset).concat(choices.slice(0, offset));
}

function shuffledWords(vi, salt) {
  const words = vi.split(' ').map((word, index) => ({ word, index }));
  const bag = [...words];
  for (let index = bag.length - 1; index > 0; index -= 1) {
    salt = (salt * 1664525 + 1013904223) >>> 0;
    const other = salt % (index + 1);
    [bag[index], bag[other]] = [bag[other], bag[index]];
  }
  if (bag.map(item => item.word).join(' ') === vi) bag.reverse();
  return bag;
}

export function SentencePractice({ item, mode, skill, accent, card, turn, onAnswer, onNext, onTextFallback }) {
  const [attempt, setAttempt] = useState(0);
  const [value, setValue] = useState('');
  const [spoken, setSpoken] = useState(false);
  const [picked, setPicked] = useState([]);
  const [revealed, setRevealed] = useState(false);
  const [result, setResult] = useState(null);
  const [audioMissing, setAudioMissing] = useState(false);
  const started = useRef(Date.now());
  const locked = useRef(false);
  const flash = mode === 'flash';
  const listening = mode === 'listen' || mode === 'dictate';
  const speaking = mode === 'speak';
  const tiles = mode === 'arrange' ? shuffledWords(item.vi, item.order + attempt + 2027) : [];
  const listeningChoice = mode === 'listen';
  const reverseFlash = flash && skill === 'read';

  function record(correct, quality, submitted = '', observedSkill = skill) {
    if (locked.current) return;
    locked.current = true;
    setResult({ correct, submitted });
    setRevealed(true);
    onAnswer({ id: item.id, skill: observedSkill, correct: attempt ? null : correct, quality, seconds: (Date.now() - started.current) / 1000 });
  }
  function check(answer) {
    if (!answer.trim()) return;
    record(sentenceMatches(answer, [item.vi, item.formal]), undefined, answer, speaking && !spoken ? 'recall' : skill);
  }
  function retry() {
    locked.current = false;
    setAttempt(index => index + 1);
    setValue('');
    setSpoken(false);
    setPicked([]);
    setRevealed(false);
    setResult(null);
    started.current = Date.now();
  }

  return <div className="sf-practice">
    {mode === 'context' && turn && <div className="sf-prompt-incoming">
      <p lang="vi">{turn.vi}</p><small>{turn.zh}</small><p>{turn.goal}</p>
    </div>}
    {listening ? <><h3>{listeningChoice ? '聽一遍，選出意思' : '聽一遍，寫下原句'}</h3>
      <SentenceAudio text={item.vi} accent={accent} onUnavailable={() => setAudioMissing(true)} />
      {audioMissing && <button type="button" onClick={onTextFallback}>改做文字理解</button>}
    </> : <h3 lang={reverseFlash ? 'vi' : 'zh-Hant'}>{reverseFlash ? item.vi : item.zh}</h3>}
    {flash && !revealed && <button type="button" className="sf-flip" onClick={() => setRevealed(true)}>翻面看答案</button>}
    {listeningChoice && !result && <div className="sf-option-grid" role="group" aria-label="意思選項">
      {makeOptions(item, attempt).map(option => <button key={option.id} type="button" onClick={() => record(option.id === item.id, undefined, option.zh)}>
        {option.zh}
      </button>)}
    </div>}
    {mode === 'arrange' && !result && <div>
      <p className="sf-note">點詞塊依序組句。再點已選的詞塊可以移除。</p>
      <div className="sf-tile-tray sf-actions" aria-label="你的排列">
        {picked.map(index => <button key={index} type="button" onClick={() => setPicked(values => values.filter(value => value !== index))}>{item.vi.split(' ')[index]}</button>)}
      </div>
      <div className="sf-actions" role="group" aria-label="待選詞塊">{tiles.filter(tile => !picked.includes(tile.index)).map(tile =>
        <button lang="vi" type="button" key={tile.index} onClick={() => setPicked(current => [...current, tile.index])}>{tile.word}</button>)}</div>
      <button className="sf-primary" type="button" disabled={picked.length !== tiles.length} onClick={() => check(picked.map(index => item.vi.split(' ')[index]).join(' '))}>對照排列</button>
    </div>}
    {!flash && !listeningChoice && mode !== 'arrange' && !result && <form onSubmit={event => { event.preventDefault(); check(value); }}>
      {speaking && <SentenceMic onResult={transcript => { setValue(transcript); setSpoken(true); }} />}
      <label className="sf-field"> {speaking ? '辨識結果或輸入文字' : '輸入越語（支援內建 Telex）'}
        <input lang="vi" value={value} autoComplete="off" spellCheck={false}
          onChange={event => { const raw = event.target.value; setValue(prev => applyTelexIfEnabled(prev, raw)); setSpoken(false); }} />
      </label>
      <div className="sf-actions">
        <button type="submit" className="sf-primary" disabled={!value.trim()}>送出對照</button>
        <button type="button" onClick={() => record(null, undefined, '', audioMissing ? 'read' : skill)}>看參考答案</button>
      </div>
    </form>}
    {(result || flash && revealed) && <div className="sf-reference" aria-live="polite">
      {result?.correct === true && <strong>與參考答案相符</strong>}
      {result?.correct === false && <strong>與參考答案不同，可以再試一次</strong>}
      {result?.submitted && <p>你的回答 <span lang={listeningChoice ? 'zh-Hant' : 'vi'}>{result.submitted}</span></p>}
      <p className="sf-vi" lang="vi">{item.vi}</p>
      <p>{item.zh}</p>
      <p className="sf-note">{item.grammar}</p>
      {!listening && <SentenceAudio text={item.vi} accent={accent} />}
    </div>}
    {flash && revealed && !result && <div className="sf-actions" aria-label="熟悉度評分">
      {RATINGS.map(rating => <button type="button" key={rating.id} onClick={() => record(rating.q >= 4, rating.q)}>
        {rating.labelZh} <small>{previewIntervals(card, Date.now())[rating.id]}</small>
      </button>)}
    </div>}
    {result && <div className="sf-actions">
      <button type="button" onClick={retry}><RotateCcw size={16} aria-hidden="true" />再試一次</button>
      {onNext && <button type="button" className="sf-primary" onClick={onNext}>下一題</button>}
    </div>}
  </div>;
}
