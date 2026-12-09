import React, { useRef, useState } from 'react';
import { ArrowRight, Bookmark, Check, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { CORE_BY_ID, DAILY_BY_ID, patternSlots, renderPattern, SENTENCE_CATEGORIES, SENTENCE_PATTERNS } from '../data/sentenceFirst.js';
import { SENTENCE_DIALOGUES } from '../data/sentenceFirstDialogues.js';
import { sentenceMatches } from '../services/sentenceFirstProgress.js';
import { removeAllMarks, toneOf, TONES } from '../services/flashcardScheduler.js';
import { SentenceAudio, SentenceMic } from './SentenceFirstPractice';

export function SentenceMaterial({ item, accent, favorite, onFavorite, onPractice, onNavigate, onMove }) {
  return <article className="sf-material">
    <header className="sf-material-heading">
      <div className="sf-eyebrow">{item.context} <span>・</span> {item.id}</div>
      <button type="button" aria-pressed={favorite} onClick={onFavorite}><Bookmark size={16} aria-hidden="true" />{favorite ? '已收藏' : '收藏'}</button>
    </header>
    <h3 className="sf-vi" lang="vi">{item.vi}</h3>
    <p>{item.zh}</p>
    <SentenceAudio key={item.id} text={item.vi} accent={accent} />
    <dl className="sf-glosses" aria-label="語塊拆解">{item.chunks.map(({ vi, zh }, index) => <div key={index}>
      <dt lang="vi">{vi}</dt><dd>{zh}</dd>
    </div>)}</dl>
    <p>{item.grammar}</p>
    {item.note && <p className="sf-note">{item.note}</p>}
    <details>
      <summary>發音與聲調</summary>
      <dl className="sf-glosses">{item.vi.split(/\s+/u).map((syllable, index) => <div key={index}>
        <dt lang="vi">{syllable}</dt><dd>{TONES[toneOf(syllable)].zh}</dd>
      </div>)}</dl>
      <p className="sf-note">這裡按拼字標示六種聲調。南部口語常合併問聲與跌聲的讀法，書寫仍保留原有聲調符號。</p>
    </details>
    {item.formal && <details><summary>較正式的說法</summary><p lang="vi">{item.formal}</p><SentenceAudio text={item.formal} accent={accent} /></details>}
    {item.pattern && <section className="sf-pattern-note" aria-label="句型與延伸">
      <h4>{item.pattern}</h4><p>{item.coreNote}</p>
      <details>
        <summary>{item.examples.length} 個延伸例句</summary>
        <ul className="sf-examples">{item.examples.map(example => <li key={example.vi}>
          <strong lang="vi">{example.vi}</strong><span>{example.zh}</span><SentenceAudio text={example.vi} accent={accent} />
        </li>)}</ul>
      </details>
    </section>}
    <div className="sf-actions sf-material-controls">
      {onMove && <button type="button" onClick={() => onMove(-1)} disabled={item.order === 1}><ChevronLeft size={16} aria-hidden="true" />上一句</button>}
      <button type="button" className="sf-primary" onClick={() => onPractice(item, 'type', 'recall')}>遮住例句，練習回想 <ArrowRight size={16} aria-hidden="true" /></button>
      <button type="button" onClick={() => onPractice(item, 'shadow', 'speak')}>跟讀</button>
      {item.dailyId && <button type="button" onClick={() => onNavigate('daily', item.dailyId)}>查看生活句</button>}
      {item.coreId && item.coreId !== item.id && <button type="button" onClick={() => onNavigate('core', item.coreId)}>查看核心句型</button>}
      {onMove && <button type="button" onClick={() => onMove(1)} disabled={item.order === 30}>下一句 <ChevronRight size={16} aria-hidden="true" /></button>}
    </div>
  </article>;
}

const searchKey = text => removeAllMarks(text).normalize('NFC').toLocaleLowerCase('vi').trim();
const PAGE_SIZE = 12;
export function DailySentenceLibrary({ items, initial, state, accent, onFavorite, onPractice, onNavigate }) {
  const [term, setTerm] = useState('');
  const [category, setCategory] = useState('');
  const [level, setLevel] = useState('');
  const [saved, setSaved] = useState(false);
  const [page, setPage] = useState(0);
  const [selection, setSelection] = useState(initial || null);
  const selectedHeading = useRef(null);
  const query = searchKey(term);
  const results = items.filter(item => (!category || item.category === category) && (!level || item.level === Number(level))
    && (!saved || state.favorites[item.id]) && (!query || searchKey(item.vi + ' ' + item.zh + ' ' + item.id).includes(query)));
  const visible = results.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  function filter(set) {
    return event => { set(event.target.value); setPage(0); };
  }
  return <div className="sf-library">
    <div className="sf-filters">
      <label className="sf-field"><span><Search size={16} aria-hidden="true" /> 搜尋中文或越文</span><input type="search" value={term} onChange={filter(setTerm)} /></label>
      <label className="sf-field">情境<select value={category} onChange={filter(setCategory)}>
        <option value="">所有情境</option>{SENTENCE_CATEGORIES.map(item => <option value={item.id} key={item.id}>{item.title}</option>)}
      </select></label>
      <label className="sf-field">難度<select value={level} onChange={filter(setLevel)}>
        <option value="">所有難度</option>{['入門', '基礎', '應用'].map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
      </select></label>
      <button type="button" aria-pressed={saved} onClick={() => { setSaved(!saved); setPage(0); }}><Bookmark size={16} aria-hidden="true" />只看收藏</button>
    </div>
    <p className="sf-note" role="status">{results.length} 句{results.length > 0 && '・第 ' + (page + 1) + ' 頁'}</p>
    {results.length > 0 && <button type="button" onClick={() => onPractice(visible[0], 'flash', 'recall', results.slice(page * PAGE_SIZE))}>快速複習搜尋結果</button>}
    {selection && <div className="sf-selected" aria-label="選取的短句">
      <button type="button" ref={selectedHeading} onClick={() => setSelection(null)}>收合句子</button>
      <SentenceMaterial item={DAILY_BY_ID[selection]} accent={accent} favorite={Boolean(state.favorites[selection])} onFavorite={() => onFavorite(selection)} onPractice={onPractice} onNavigate={onNavigate} />
    </div>}
    <ul className="sf-shelf">{visible.map(item => <li key={item.id}>
      <button type="button" aria-pressed={selection === item.id} onClick={() => {
        setSelection(item.id);
        requestAnimationFrame(() => selectedHeading.current?.focus());
      }}>
        <strong lang="vi">{item.vi}</strong><span>{item.zh}</span>
      </button>
    </li>)}</ul>
    {!visible.length && <p>找不到符合條件的短句。可以調整搜尋或篩選。</p>}
    {results.length > PAGE_SIZE && <div className="sf-actions">
      <button type="button" disabled={!page} onClick={() => setPage(value => value - 1)}>上一頁</button>
      <button type="button" disabled={(page + 1) * PAGE_SIZE >= results.length} onClick={() => setPage(value => value + 1)}>下一頁</button>
    </div>}
  </div>;
}

export function SentenceShadow({ item, accent, onAnswer, onNext }) {
  const [index, setIndex] = useState(-1);
  const [rate, setRate] = useState(1);
  const [done, setDone] = useState(false);
  const started = useRef(Date.now());
  const segment = index < 0 ? { vi: item.vi, zh: item.zh } : item.chunks[index];
  return <div className="sf-practice">
    <p className="sf-note">先聽一小段，跟著說。最後試著完整唸一句。</p>
    <div className="sf-actions">
      <button type="button" aria-pressed={index === -1} onClick={() => setIndex(-1)}>整句</button>
      {item.chunks.map((chunk, i) => <button type="button" key={i} aria-pressed={index === i} onClick={() => setIndex(i)}>第 {i + 1} 段</button>)}
    </div>
    <label className="sf-field sf-narrow">播放速度<select value={rate} onChange={event => setRate(Number(event.target.value))}>
      <option value={0.65}>0.65 倍</option><option value={0.8}>0.8 倍</option><option value={1}>原速</option><option value={1.15}>1.15 倍</option>
    </select></label>
    <div className="sf-reference"><p className="sf-vi" lang="vi">{segment.vi}</p><p>{segment.zh}</p>
      <SentenceAudio key={index} text={segment.vi} rate={rate} accent={accent} />
    </div>
    <div className="sf-actions">
      <button type="button" className="sf-primary" disabled={done} onClick={() => {
        setDone(true);
        onAnswer({ id: item.id, skill: 'speak', correct: null, seconds: (Date.now() - started.current) / 1000 });
      }}>{done ? '已記錄跟讀' : '我已跟讀'}</button>
      {onNext && <button type="button" onClick={onNext}>下一句</button>}
    </div>
  </div>;
}

export function SentencePatterns({ accent, onAnswer, onPractice }) {
  const [patternIndex, setPattern] = useState(0);
  const [selections, setSelections] = useState([0, 0, 0, 0]);
  const [exercise, setExercise] = useState('explore');
  const [value, setValue] = useState('');
  const [feedback, setFeedback] = useState(null);
  const started = useRef(Date.now());
  const pattern = SENTENCE_PATTERNS[patternIndex];
  const sample = renderPattern(pattern, selections);
  const transformed = renderPattern(pattern, [...selections.slice(0, 3), exercise === 'negative' ? 1 : 2]);
  const affirmative = renderPattern(pattern, [...selections.slice(0, 3), 0]);
  const isTransform = exercise === 'transform' || exercise === 'negative';
  const reference = isTransform ? transformed.vi : exercise === 'fill' ? sample.blank.answer : sample.vi;
  function reset() { setValue(''); setFeedback(null); started.current = Date.now(); }
  function submit(event) {
    event.preventDefault();
    if (feedback || !value.trim()) return;
    const match = sentenceMatches(value, [reference]);
    setFeedback({ match });
    onAnswer({ id: pattern.coreId, skill: 'apply', correct: exercise === 'free' ? (match ? true : null) : match, seconds: (Date.now() - started.current) / 1000 });
  }
  return <div className="sf-activities">
    <label className="sf-field sf-narrow">句型<select value={patternIndex} onChange={event => {
      setPattern(Number(event.target.value)); setSelections([0, 0, 0, 0]); setExercise('explore'); reset();
    }}>{SENTENCE_PATTERNS.map((item, index) => <option value={index} key={item.id}>{item.title}</option>)}</select></label>
    <div className="sf-slots">{patternSlots(pattern).map(([label, options], index) => <label className="sf-field" key={label}>
      {label}<select value={selections[index]} onChange={event => {
        const selection = Number(event.target.value);
        setSelections(values => values.map((value, i) => i === index ? selection : value)); reset();
      }}>{options.map(([vi, zh], i) => <option key={vi} value={i}>{index === 3 ? zh : vi + '・' + zh}</option>)}</select>
    </label>)}</div>
    <div className="sf-actions" aria-label="造句練習">
      {[['explore', '替換示範'], ['fill', '填空'], ['transform', '改成問句'],
        ...(pattern.id === 'PATTERN-004' ? [] : [['negative', '改成否定']]), ['free', '自由造句']].map(([id, label]) =>
        <button type="button" key={id} aria-pressed={exercise === id} onClick={() => { setExercise(id); reset(); }}>{label}</button>)}
      <button type="button" onClick={() => onPractice(CORE_BY_ID[pattern.coreId], 'arrange', 'apply')}>詞塊排序</button>
    </div>
    {exercise === 'explore' ? <div className="sf-reference"><p className="sf-vi" lang="vi">{sample.vi}{sample.isQuestion && '?'}</p><p>{sample.zh}</p>
      <SentenceAudio key={sample.vi} text={sample.vi} accent={accent} /><p className="sf-note">{pattern.note}</p>
    </div> : <form onSubmit={submit}>
      <p>{exercise === 'negative' ? '保持人稱、活動和時間，把句子換成否定句。'
        : exercise === 'transform' ? sample.transformation : exercise === 'fill' ? sample.zh : '用目前選的語塊造一句。你也可以加入自己的詞，再用參考句對照。'}</p>
      {exercise !== 'free' && <p className="sf-vi" lang="vi">{isTransform ? affirmative.vi : sample.blank.text}</p>}
      {exercise === 'free' && <p>{sample.zh}</p>}
      <label className="sf-field">你的越文<input lang="vi" value={value} readOnly={Boolean(feedback)} onChange={event => setValue(event.target.value)} /></label>
      {feedback ? <div className="sf-reference" aria-live="polite">
        <p>{feedback.match ? '與參考答案相符。' : exercise === 'free' ? '對照這個例句，檢查你的語序與用法。' : '與參考答案不同。'}</p>
        <p lang="vi">{exercise === 'fill' ? sample.vi : reference}</p><p className="sf-note">{pattern.note}</p>
        <button type="button" onClick={reset}>再試一次</button>
      </div> : <button type="submit" className="sf-primary" disabled={!value.trim()}>對照造句</button>}
    </form>}
  </div>;
}

export function SentenceConversation({ accent, state, onAnswer, onScene }) {
  const [selected, setSelected] = useState(0);
  const [round, setRound] = useState(0);
  const [value, setValue] = useState('');
  const [spoken, setSpoken] = useState(false);
  const [assist, setAssist] = useState(false);
  const [result, setResult] = useState(null);
  const started = useRef(Date.now());
  const scene = SENTENCE_DIALOGUES[selected];
  const turn = scene.turns[round];
  const answer = turn && DAILY_BY_ID[turn.dailyId];
  function resetTurn() { setValue(''); setSpoken(false); setAssist(false); setResult(null); started.current = Date.now(); }
  function check(skip) {
    if (result || !skip && !value.trim()) return;
    const match = !skip && sentenceMatches(value, [answer.vi, answer.formal]);
    setResult({ match, skip });
    onAnswer({ id: answer.id, skill: spoken ? 'speak' : 'recall', correct: skip || assist || !match ? null : true, seconds: (Date.now() - started.current) / 1000 });
  }
  return <div className="sf-dialog">
    <label className="sf-field sf-narrow">對話情境<select value={selected} onChange={event => { setSelected(Number(event.target.value)); setRound(0); resetTurn(); }}>
      {SENTENCE_DIALOGUES.map((item, index) => <option value={index} key={item.id}>{item.title}{state.scenes[item.id] ? ' ✓' : ''}</option>)}
    </select></label>
    {turn ? <div key={scene.id + round}>
      <div className="sf-prompt-incoming"><span>{scene.role}・第 {round + 1}／{scene.turns.length} 輪</span>
        <p className="sf-vi" lang="vi">{turn.vi}</p>
        {round === 0 && <p>{turn.zh}</p>}
        <SentenceAudio text={turn.vi} accent={accent} />
      </div>
      <h3>{turn.goal}</h3>
      {!result && round < 2 && <button type="button" aria-expanded={assist} onClick={() => setAssist(true)}>看關鍵詞提示</button>}
      {!result && round >= 2 && <button type="button" aria-expanded={assist} onClick={() => setAssist(true)}>我卡住了</button>}
      {assist && <p>{turn.zh} <span lang="vi">・{turn.cue}</span></p>}
      {!result ? <form onSubmit={event => { event.preventDefault(); check(false); }}>
        <SentenceMic onResult={transcript => { setValue(transcript); setSpoken(true); }} />
        <label className="sf-field">你的回應<input lang="vi" value={value} onChange={event => { setValue(event.target.value); setSpoken(false); }} /></label>
        <div className="sf-actions"><button className="sf-primary" type="submit" disabled={!value.trim()}>對照回應</button>
          <button type="button" onClick={() => check(true)}>看示範</button></div>
      </form> : <div className="sf-reference" aria-live="polite">
        <p>{result.match ? '你的回應與示範相符。' : '參考這個說法，試著再說一遍。'}</p>
        <p className="sf-vi" lang="vi">{answer.vi}</p><p>{answer.zh}</p>
        <SentenceAudio text={answer.vi} accent={accent} />
        <button className="sf-primary" type="button" onClick={() => {
          if (round + 1 === scene.turns.length) onScene(scene.id);
          setRound(round + 1); resetTurn();
        }}>{round + 1 < scene.turns.length ? '下一輪' : '完成對話'}</button>
      </div>}
    </div> : <div className="sf-reference" role="status">
      <h3><Check size={20} aria-hidden="true" /> 完成 {scene.title}</h3>
      <button type="button" onClick={() => { setRound(0); resetTurn(); }}>再練一次</button>
    </div>}
  </div>;
}
