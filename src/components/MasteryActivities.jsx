import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark, Check, Copy, Download, Eye, EyeOff, HelpCircle, Keyboard, Mic, Pause, Play, Square, Volume2, X,
} from 'lucide-react';
import modelAudio from '../data/mastery/audio.json';
import { isPlainChunk } from '../data/mastery/course.js';
import { STAGE_MATERIALS } from '../data/mastery/materials.js';
import { STAGE_BY_ID } from '../data/mastery/stages.js';
import {
  buildPlacementReport, compareText, feedbackPrompt, PASS, reviewWriting,
  speakingFeedbackPrompt, summarizeDiff, words,
} from '../services/masteryEngine.js';
import { audioEngine } from '../services/audioEngine';
import { bookmarkService } from '../services/bookmarkService';
import {
  applyTelexInput, applyToneToEnd, VIET_QUICK_CHARS, VIET_QUICK_TONES,
} from '../utils/vietTelex.js';

const DRAFTS = 'viet_mastery_drafts';
const TELEX_PREF = 'viet_telex_enabled';
const percent = value => `${Math.round(value * 100)}%`;
const KIND_TEXT = { ok: '正確', tone: '聲調不同', mark: '母音或 đ 不同', wrong: '用字不同', missing: '漏掉', extra: '多出來' };
const PLACEMENT_KIND_LABEL = { listen: '聽力辨識', read: '閱讀理解', usage: '語法與語用' };

function readTelexPref() {
  try { return localStorage.getItem(TELEX_PREF) !== 'false'; } catch { return true; }
}

function writeTelexPref(value) {
  try { localStorage.setItem(TELEX_PREF, String(Boolean(value))); } catch { /* Optional preference. */ }
}

function extensionForMime(mimeType) {
  const lower = String(mimeType || '').toLowerCase();
  if (lower.includes('mp4') || lower.includes('m4a')) return 'm4a';
  if (lower.includes('ogg')) return 'ogg';
  if (lower.includes('wav')) return 'wav';
  return 'webm';
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Builds a masked first-letter outline hint (e.g. "Ch__ a__.") so stuck beginners keep going. */
export function buildDictationHint(model) {
  return String(model || '').replace(/[\p{L}\p{M}]+/gu, token => {
    const chars = [...token.normalize('NFC')];
    if (chars.length <= 1) return '_';
    return chars[0] + '_'.repeat(Math.min(4, chars.length - 1));
  });
}

/** Splits a Vietnamese sentence into normal text and matched plain-chunk slots for Cloze practice. */
export function buildClozeSegments(lineText, plainChunks) {
  const terms = [...new Set(plainChunks.map(item => item.vi.trim()).filter(term => term.length >= 2))]
    .sort((a, b) => b.length - a.length);
  if (!terms.length) return [{ type: 'text', value: lineText }];
  const pattern = new RegExp(`(?<!\\p{L})(${terms.map(escapeRegex).join('|')})(?!\\p{L})`, 'giu');
  const out = [];
  let cursor = 0;
  for (const match of lineText.matchAll(pattern)) {
    const start = match.index;
    if (start > cursor) out.push({ type: 'text', value: lineText.slice(cursor, start) });
    out.push({ type: 'blank', value: match[0] });
    cursor = start + match[0].length;
  }
  if (cursor < lineText.length) out.push({ type: 'text', value: lineText.slice(cursor) });
  return out;
}

/** Single shared Vietnamese Telex toolbar per step (eliminates duplicate per-question bars). */
export function VietTelexBar({ enabled, onToggle, onInsertChar, onApplyTone, compact = false }) {
  const [showHelper, setShowHelper] = useState(false);
  return <div className="ms-telex-bar">
    <div className="ms-telex-controls">
      <button type="button" className="ms-chip-btn" aria-pressed={enabled} onClick={() => onToggle(!enabled)}>
        <Keyboard size={15} aria-hidden="true" />
        {enabled ? '內建 Telex：開啟' : '內建 Telex：關閉'}
      </button>
      <button type="button" className="ms-chip-btn" aria-expanded={showHelper} onClick={() => setShowHelper(open => !open)}>
        {showHelper ? '收起母音／聲調鍵盤' : '母音／聲調鍵盤'}
      </button>
      {enabled && !compact && <span className="sf-note">aa→â・aw→ă・ee→ê・oo→ô・ow→ơ・uw→ư・dd→đ｜聲調 sˊ fˋ r̉ x˜ j. z清</span>}
    </div>
    {showHelper && <div className="ms-telex-pad" role="group" aria-label="越南文母音與聲調快捷輸入">
      <div className="ms-telex-row">
        <span className="ms-tag">母音／đ</span>
        {VIET_QUICK_CHARS.map(item => <button type="button" key={item.char} className="ms-key-btn" title={`${item.char}（Telex: ${item.key}）`}
          onMouseDown={event => event.preventDefault()} onClick={() => onInsertChar(item.char)}>{item.label}</button>)}
      </div>
      <div className="ms-telex-row">
        <span className="ms-tag">前字加調</span>
        {VIET_QUICK_TONES.map(item => <button type="button" key={item.key} className="ms-key-btn" title={item.name}
          onMouseDown={event => event.preventDefault()} onClick={() => onApplyTone(item.key)}>{item.label}</button>)}
      </div>
    </div>}
  </div>;
}

/** Plays one or many lines with multi-speed and optional shadowing-pause support. */
export function LinePlayer({ lines, accent, label = '播放', speeds = [1, 0.75], allowShadowPause = false, onLineChange, children }) {
  const [at, setAt] = useState(-1);
  const [activeRate, setActiveRate] = useState(1);
  const [shadowPause, setShadowPause] = useState(false);
  const [pauseSeconds, setPauseSeconds] = useState(0);
  const [failed, setFailed] = useState(false);
  const run = useRef(0);
  const active = useRef(false);
  const shadowRef = useRef(shadowPause);
  shadowRef.current = shadowPause;
  const pauseTimer = useRef(null);
  const tickTimer = useRef(null);
  const key = React.useId();
  const reportLine = useRef(onLineChange);
  reportLine.current = onLineChange;

  const clearTimers = () => {
    clearTimeout(pauseTimer.current);
    clearInterval(tickTimer.current);
    pauseTimer.current = null;
    tickTimer.current = null;
    setPauseSeconds(0);
  };

  const halt = () => {
    clearTimers();
    run.current += 1;
    active.current = false;
    setAt(-1);
    reportLine.current?.(-1);
  };
  useEffect(() => {
    const offStop = audioEngine.onStop(halt);
    const off = audioEngine.subscribe(state => { if (state.isPlaying && !String(state.activeKey).startsWith(key)) halt(); });
    return () => { offStop(); off(); clearTimers(); if (active.current) audioEngine.stop(); };
  }, [key]);

  const start = rate => {
    clearTimers();
    audioEngine.stop();
    setFailed(false);
    setActiveRate(rate);
    const token = run.current += 1;
    active.current = true;
    const step = index => {
      if (run.current !== token) return;
      if (index >= lines.length) {
        clearTimers();
        active.current = false;
        setAt(-1);
        reportLine.current?.(-1);
        return;
      }
      setAt(index);
      reportLine.current?.(index);
      audioEngine.speak(lines[index], {
        key: `${key}${index}`, accent, rate, localFile: modelAudio[lines[index]],
        onEnd: () => {
          if (run.current !== token) return;
          if (allowShadowPause && shadowRef.current && index < lines.length) {
            const count = Math.max(4, words(lines[index]).length);
            const gapMs = Math.min(5500, Math.max(2200, Math.round((count * 320) / rate)));
            const deadline = Date.now() + gapMs;
            setPauseSeconds(Math.ceil(gapMs / 1000));
            tickTimer.current = setInterval(() => {
              if (run.current !== token) { clearTimers(); return; }
              const remain = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
              setPauseSeconds(remain);
            }, 250);
            pauseTimer.current = setTimeout(() => {
              clearTimers();
              step(index + 1);
            }, gapMs);
          } else {
            step(index + 1);
          }
        },
        onError: () => {
          if (run.current === token) {
            clearTimers();
            active.current = false;
            setFailed(true);
            setAt(-1);
            reportLine.current?.(-1);
          }
        },
      });
    };
    step(0);
  };
  const playing = at >= 0;
  const rateLabel = rate => (rate === 1 ? label : rate === 0.75 ? '0.75× 慢速' : `${rate}×`);
  return <div className="ms-player">
    <div className="sf-actions">
      {speeds.map(rate => <button type="button" key={rate} aria-pressed={playing && activeRate === rate} onClick={() => start(rate)}>
        {rate === 1 && <Volume2 size={17} aria-hidden="true" />}{rateLabel(rate)}
      </button>)}
      {allowShadowPause && lines.length > 1 && <button type="button" aria-pressed={shadowPause} onClick={() => setShadowPause(on => !on)}>
        <Pause size={15} aria-hidden="true" />{shadowPause ? '跟讀停頓：開' : '跟讀停頓'}
      </button>}
      {playing && <button type="button" onClick={() => { audioEngine.stop(); halt(); }}><Square size={14} aria-hidden="true" />停止</button>}
      {children}
    </div>
    <span role="status" className="sf-note">
      {failed ? '這段音檔目前無法播放，請確認網路後再試。'
        : pauseSeconds > 0 ? `第 ${at + 1} / ${lines.length} 句・輪到你大聲跟讀（剩 ${pauseSeconds} 秒）…`
          : playing && lines.length > 1 ? `第 ${at + 1} / ${lines.length} 句（${activeRate}×）` : ''}
    </span>
  </div>;
}

export function Diff({ result }) {
  const wrong = result.tokens.filter(token => token.kind !== 'ok');
  return <div className="ms-diff">
    <p lang="vi">{result.tokens.map((token, index) => <span key={index} className={`ms-${token.kind}`}>{token.word || token.typed} </span>)}</p>
    {wrong.length > 0 && <ul>{wrong.slice(0, 6).map((token, index) => <li key={index}>
      <strong>{KIND_TEXT[token.kind]}</strong>　{token.typed && <span lang="vi">你寫 {token.typed}</span>}{token.typed && token.word && ' → '}<span lang="vi">{token.word}</span>
    </li>)}</ul>}
  </div>;
}

function TypedItem({ label, model, onScore, telexEnabled, allowHint = false, onRegisterActive, children }) {
  const [value, setValue] = useState('');
  const [result, setResult] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const inputRef = useRef(null);

  const registerMe = () => {
    onRegisterActive?.({
      insert: ch => { setValue(prev => prev + ch); inputRef.current?.focus(); },
      tone: key => { setValue(prev => applyToneToEnd(prev, key)); inputRef.current?.focus(); },
    });
  };

  const handleChange = event => {
    const raw = event.target.value;
    setValue(prev => (telexEnabled ? applyTelexInput(prev, raw) : raw));
  };

  const submit = event => {
    event.preventDefault();
    const next = compareText(model, value);
    setResult(next);
    // The first answer counts. Later attempts are for practice.
    if (!result) onScore(next);
  };
  return <form className="ms-item" onSubmit={submit}>
    {children}
    <label className="sf-field">{label}
      <input ref={inputRef} lang="vi" value={value} autoComplete="off" autoCapitalize="none" spellCheck={false}
        onFocus={registerMe} onChange={handleChange} />
    </label>
    {showHint && !result && <p className="sf-note" lang="vi">輪廓提示：{buildDictationHint(model)}</p>}
    <div className="sf-actions">
      <button type="submit" disabled={!value.trim()}>{result ? '再對一次' : '對答案'}</button>
      {allowHint && !result && !showHint && <button type="button" className="ms-chip-btn" onClick={() => setShowHint(true)}>
        <HelpCircle size={14} aria-hidden="true" />提示首字輪廓
      </button>}
    </div>
    {result && <div aria-live="polite"><strong>{percent(result.score)} 相符{showHint ? '（已看輪廓提示）' : ''}</strong><Diff result={result} /></div>}
  </form>;
}

function useScores(total, onFinish) {
  const scores = useRef({});
  const [count, setCount] = useState(0);
  const add = (id, score) => {
    if (id in scores.current) return;
    scores.current[id] = score;
    const values = Object.values(scores.current);
    setCount(values.length);
    if (values.length === total) onFinish(values.reduce((sum, item) => sum + item, 0) / total);
  };
  return [count, add];
}

export function Outcome({ score, passed, children }) {
  return <div className="sf-reference" role="status">
    <strong>{passed ? <><Check size={18} aria-hidden="true" /> 這一關通過（{percent(score)}）</> : <><X size={18} aria-hidden="true" /> {percent(score)}，還差一點</>}</strong>
    <p>{children}</p>
  </div>;
}

export function ListenStep({ unit, accent, onResult }) {
  const lines = unit.lines.filter(line => line.dictate);
  const [telexEnabled, setTelexEnabled] = useState(readTelexPref);
  const [score, setScore] = useState(null);
  const [diffSummary, setDiffSummary] = useState(null);
  const diffs = useRef({});
  const activeField = useRef(null);
  const toggleTelex = next => { setTelexEnabled(next); writeTelexPref(next); };
  const [count, add] = useScores(lines.length, value => {
    const summary = summarizeDiff(Object.values(diffs.current));
    setScore(value);
    setDiffSummary(summary);
    onResult(value, value >= PASS, summary);
  });
  return <>
    <p>先盲聽全文兩遍（支援 0.75×–1.25× 語速與跟讀停頓），再完成 {lines.length} 句聽寫。下方已啟用共用 Telex 輸入，點選任一輸入框即可直接打字或按快捷鍵。</p>
    <LinePlayer lines={unit.lines.map(line => line.vi)} accent={accent} label="1× 聽全文" speeds={[0.75, 1, 1.15, 1.25]} allowShadowPause />
    <VietTelexBar enabled={telexEnabled} onToggle={toggleTelex}
      onInsertChar={ch => activeField.current?.insert(ch)}
      onApplyTone={key => activeField.current?.tone(key)} />
    <ol className="ms-list">{lines.map((line, index) => <li key={line.vi}>
      <TypedItem label={`聽寫 ${index + 1}`} model={line.vi} telexEnabled={telexEnabled} allowHint
        onRegisterActive={api => { activeField.current = api; }}
        onScore={res => { diffs.current[index] = res; add(index, res.score); }}>
        <LinePlayer lines={[line.vi]} accent={accent} speeds={[1, 0.75, 1.15]} />
      </TypedItem>
    </li>)}</ol>
    {score === null ? <p className="sf-note">已完成 {count} / {lines.length} 句。平均 {percent(PASS)} 通過，每句以第一次作答計分。</p>
      : <Outcome score={score} passed={score >= PASS}>
        {score >= PASS ? '接著讀課文，確認剛才聽到的內容，並把重點語塊收進生詞本。' : '看下方哪一類錯誤最多：聲調錯就用 0.75× 慢速重聽，用字錯就先讀課文再回來。'}
        {diffSummary && diffSummary.totalErrors > 0 && <span className="ms-error-strip">
          本次錯因統計：聲調 {diffSummary.tone}・母音／đ {diffSummary.mark}・用字 {diffSummary.wrong}・漏字 {diffSummary.missing}・多字 {diffSummary.extra}
        </span>}
      </Outcome>}
  </>;
}

export function Choice({ item, onAnswer }) {
  const [picked, setPicked] = useState(null);
  return <fieldset className="ms-item" disabled={picked !== null}>
    <legend>{item.prompt}</legend>
    <div className="ms-options">{item.options.map(option => <button key={option} type="button"
      className={picked === null ? '' : option === item.answer ? 'ms-right' : option === picked ? 'ms-miss' : ''}
      onClick={() => { setPicked(option); onAnswer(option === item.answer); }}>{option}</button>)}</div>
    {picked !== null && <p role="status"><strong>{picked === item.answer ? '答對了。' : `正解：${item.answer}。`}</strong>{item.why}</p>}
  </fieldset>;
}

export function ReadStep({ unit, accent, onResult }) {
  const [zh, setZh] = useState(false);
  const [cloze, setCloze] = useState(false);
  const [revealed, setRevealed] = useState({});
  const [score, setScore] = useState(null);
  const [playingLine, setPlayingLine] = useState(-1);
  const [savedChunks, setSavedChunks] = useState(() => Object.fromEntries(
    unit.chunks.map(chunk => [chunk.vi, bookmarkService.isBookmarked(chunk.vi)]),
  ));
  const plainChunks = useMemo(() => unit.chunks.filter(isPlainChunk), [unit.chunks]);
  const lineSegments = useMemo(
    () => unit.lines.map(line => buildClozeSegments(line.vi, plainChunks)),
    [unit.lines, plainChunks],
  );
  const total = unit.questions.length;
  const pass = value => value >= 0.65;
  const [, add] = useScores(total, value => { setScore(value); onResult(value, pass(value)); });

  const toggleCloze = () => {
    setCloze(on => !on);
    setRevealed({});
  };

  const toggleChunkBookmark = chunk => {
    const stage = STAGE_BY_ID[unit.stage];
    const nowSaved = bookmarkService.toggle({
      id: `mastery_${unit.id}_${chunk.vi}`,
      viet: chunk.vi,
      zh: chunk.zh,
      category: `${stage.cefr}・${unit.title}`,
      module: 'mastery',
      tag: '七階段語塊',
      note: chunk.note || unit.focus.title,
    });
    setSavedChunks(prev => ({ ...prev, [chunk.vi]: nowSaved }));
  };

  return <>
    <p>先不看翻譯讀一遍，做完理解題，再打開中文核對。也可開啟「語塊挖空自測」遮住重點搭配主動回想，或開「跟讀停頓」逐句朗讀。</p>
    <LinePlayer lines={unit.lines.map(line => line.vi)} accent={accent} label="1× 聽全文" speeds={[0.75, 1, 1.15, 1.25]} allowShadowPause onLineChange={setPlayingLine}>
      <button type="button" aria-pressed={zh} onClick={() => setZh(!zh)}>{zh ? '隱藏中文' : '顯示中文'}</button>
      <button type="button" aria-pressed={cloze} onClick={toggleCloze}>
        {cloze ? <Eye size={15} aria-hidden="true" /> : <EyeOff size={15} aria-hidden="true" />}
        {cloze ? '關閉挖空' : '語塊挖空自測'}
      </button>
    </LinePlayer>
    <ol className="ms-text">{unit.lines.map((line, lineIdx) => <li key={line.vi} className={playingLine === lineIdx ? 'ms-line-active' : undefined}>
      <button type="button" aria-label="播放這句" onClick={() => audioEngine.speak(line.vi, { accent, localFile: modelAudio[line.vi] })}><Volume2 size={16} aria-hidden="true" /></button>
      <div>
        <p lang="vi">
          {line.speaker && <b>{line.speaker}：</b>}
          {!cloze ? line.vi : lineSegments[lineIdx].map((seg, segIdx) => {
            if (seg.type === 'text') return <React.Fragment key={segIdx}>{seg.value}</React.Fragment>;
            const slotKey = `${lineIdx}-${segIdx}`;
            const isOpen = Boolean(revealed[slotKey]);
            return <button type="button" key={slotKey} className={isOpen ? 'ms-cloze-revealed' : 'ms-cloze-blank'}
              onClick={() => setRevealed(prev => ({ ...prev, [slotKey]: !prev[slotKey] }))}>
              {isOpen ? seg.value : '［回想語塊］'}
            </button>;
          })}
        </p>
        {zh && <p className="sf-note">{line.zh}</p>}
      </div>
    </li>)}</ol>
    <h3>理解檢查</h3>
    {unit.questions.map((item, index) => <Choice key={item.prompt} item={item} onAnswer={ok => add(index, Number(ok))} />)}
    {score !== null && <Outcome score={score} passed={pass(score)}>{pass(score) ? '把下面的語塊整組記起來，說和寫都會用到。' : '回到課文找出每題的根據，再重做一次。'}</Outcome>}
    <h3>整組記的語塊</h3>
    <dl className="ms-chunks">{unit.chunks.map(chunk => <div key={chunk.vi}>
      <dt lang="vi">
        <span>{chunk.vi}</span>
        <span className="ms-chunk-btns">
          {isPlainChunk(chunk) && <button type="button" aria-label={`播放 ${chunk.vi}`} onClick={() => audioEngine.speak(chunk.vi, { accent, localFile: modelAudio[chunk.vi] })}><Volume2 size={15} aria-hidden="true" /></button>}
          <button type="button" aria-pressed={Boolean(savedChunks[chunk.vi])} aria-label={savedChunks[chunk.vi] ? `移出生詞本：${chunk.vi}` : `收藏至生詞本：${chunk.vi}`}
            title={savedChunks[chunk.vi] ? '已收藏至生詞本' : '加入生詞本'} onClick={() => toggleChunkBookmark(chunk)}>
            <Bookmark size={15} fill={savedChunks[chunk.vi] ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        </span>
      </dt>
      <dd>{chunk.zh}{chunk.note && <small>{chunk.note}</small>}</dd>
    </div>)}</dl>
    <section className="sf-reference"><h3>{unit.focus.title}</h3><ul className="ms-points">{unit.focus.points.map(point => <li key={point}>{point}</li>)}</ul></section>
  </>;
}

const ROUNDS = [1, 0.75, 0.5];
const DEFAULT_SELF = ['重點都說到了', '全程沒有看稿或切換中文', '聽錄音時，每個字的聲調聽得出來', '第三輪比第一輪順'];

export function SpeakStep({ unit, accent, onResult }) {
  const seconds = STAGE_BY_ID[unit.stage].speakSeconds;
  const rubric = STAGE_MATERIALS[unit.stage]?.speakRubric || DEFAULT_SELF;
  const [left, setLeft] = useState(null);
  const [takes, setTakes] = useState([]);
  const [notice, setNotice] = useState('');
  const [copied, setCopied] = useState('');
  const [marks, setMarks] = useState([]);
  const [score, setScore] = useState(null);
  const session = useRef({});
  const urls = useRef([]);
  const round = Math.min(takes.length, ROUNDS.length - 1);
  const finish = () => {
    const { timer, recorder, stream } = session.current;
    if (!timer) return;
    clearInterval(timer);
    session.current = {};
    setLeft(null);
    if (recorder?.state === 'recording') recorder.stop();
    else setTakes(list => [...list, null]);
    stream?.getTracks().forEach(track => track.stop());
  };
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearInterval(session.current.timer);
      session.current.stream?.getTracks().forEach(track => track.stop());
      session.current = {};
      urls.current.forEach(url => URL.revokeObjectURL(url));
    };
  }, []);
  async function start() {
    audioEngine.stop();
    session.current = { timer: -1 };
    setLeft(Math.round(seconds * ROUNDS[round]));
    let recorder;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recorder = new MediaRecorder(stream);
      const parts = [];
      recorder.ondataavailable = event => parts.push(event.data);
      recorder.onstop = () => {
        if (!mounted.current) return;
        const mimeType = recorder.mimeType || 'audio/webm';
        const url = URL.createObjectURL(new Blob(parts, { type: mimeType }));
        urls.current.push(url);
        setTakes(list => [...list, { url, ext: extensionForMime(mimeType) }]);
      };
      recorder.start();
      setNotice('');
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      recorder = stream = null;
      setNotice('沒有使用麥克風。計時照常進行，請出聲說完，或用手機另外錄音。');
    }
    if (!mounted.current) { stream?.getTracks().forEach(track => track.stop()); return; }
    const end = Date.now() + seconds * ROUNDS[round] * 1000;
    const timer = setInterval(() => {
      const rest = Math.ceil((end - Date.now()) / 1000);
      if (rest <= 0) finish(); else setLeft(rest);
    }, 250);
    session.current = { timer, recorder, stream };
  }

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(speakingFeedbackPrompt(unit));
      setCopied('已複製口說回饋提示詞。可連同下載的錄音一起傳給母語老師或語伴。');
    } catch {
      setCopied('瀏覽器不允許複製，請手動截圖題目傳給老師。');
    }
  };

  const running = left !== null;
  return <>
    <p>採用 4/3/2 流暢壓縮法：同一個內容說三輪，時間一輪比一輪短（100% → 75% → 50%）。先用「跟讀停頓」暖身，第一輪求完整，第三輪逼出自然語塊提取。</p>
    <section className="sf-reference"><h3>{unit.speak.task}</h3>
      <p>可以用上：{unit.speak.cues.map(cue => <span className="ms-cue" lang="vi" key={cue}>{cue}</span>)}</p></section>
    <LinePlayer lines={unit.lines.map(line => line.vi)} accent={accent} label="先聽示範節奏" speeds={[0.75, 1, 1.15]} allowShadowPause />
    <div className="sf-actions">
      {running ? <button type="button" className="sf-primary" onClick={finish} disabled={session.current.timer === -1}><Square size={15} aria-hidden="true" />說完了（剩 {left} 秒）</button>
        : <button type="button" className="sf-primary" onClick={start} disabled={takes.length >= 9}><Mic size={17} aria-hidden="true" />{takes.length < 3 ? `第 ${takes.length + 1} 輪・${Math.round(seconds * ROUNDS[round])} 秒` : '再錄一輪'}</button>}
      <button type="button" onClick={copyPrompt}><Copy size={16} aria-hidden="true" />複製請老師評分提示詞</button>
    </div>
    <p className="sf-note" role="status">{copied || notice || '錄音只留在這個頁面，不會自動上傳；可下載保存或傳給母語老師回饋。'}</p>
    {takes.some(Boolean) && <ol className="ms-takes">{takes.map((take, index) => take && <li key={take.url}>
      <span>第 {index + 1} 輪</span>
      <audio controls src={take.url} aria-label={`第 ${index + 1} 輪錄音`} />
      <a className="ms-download-link" href={take.url} download={`viet-${unit.id}-round${index + 1}.${take.ext}`}>
        <Download size={15} aria-hidden="true" />下載錄音
      </a>
    </li>)}</ol>}
    {takes.length >= 3 && <fieldset className="ms-item"><legend>聽完自己的錄音，依本階段標準誠實勾選</legend>
      {rubric.map((label, index) => <label className="ms-check" key={label}><input type="checkbox" checked={Boolean(marks[index])}
        onChange={() => setMarks(list => rubric.map((_, at) => (at === index ? !list[at] : Boolean(list[at]))))} />{label}</label>)}
      <button type="button" className="sf-primary" onClick={() => {
        const value = marks.filter(Boolean).length / rubric.length;
        setScore(value);
        onResult(value, value >= 0.75);
      }}>記錄這次口說</button>
    </fieldset>}
    {score !== null && <Outcome score={score} passed={score >= 0.75}>這是自我評量。下載最滿意的一輪錄音，每月至少請一位母語老師或語伴聽一次，才能校正自己聽不出來的聲調與語用問題。</Outcome>}
  </>;
}

const readDrafts = () => { try { return JSON.parse(localStorage.getItem(DRAFTS)) || {}; } catch { return {}; } };

export function WriteStep({ unit, accent, onResult }) {
  const [text, setText] = useState(() => readDrafts()[unit.id] || '');
  const [telexEnabled, setTelexEnabled] = useState(readTelexPref);
  const [review, setReview] = useState(null);
  const [copied, setCopied] = useState('');
  const [showModel, setShowModel] = useState(false);
  const areaRef = useRef(null);
  const activeField = useRef(null);

  const toggleTelex = next => { setTelexEnabled(next); writeTelexPref(next); };
  const saveRaw = value => {
    setText(value);
    setReview(null);
    try { localStorage.setItem(DRAFTS, JSON.stringify({ ...readDrafts(), [unit.id]: value })); } catch { /* Writing still works. */ }
  };
  const registerTextarea = () => {
    activeField.current = {
      insert: ch => { saveRaw(text + ch); areaRef.current?.focus(); },
      tone: key => { saveRaw(applyToneToEnd(text, key)); areaRef.current?.focus(); },
    };
  };
  const handleTextarea = event => {
    const raw = event.target.value;
    saveRaw(telexEnabled ? applyTelexInput(text, raw) : raw);
  };
  const liveStats = reviewWriting(unit, text);

  const submit = () => {
    const next = reviewWriting(unit, text);
    setReview(next);
    onResult(next.score, next.passed);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(feedbackPrompt(unit, text));
      setCopied('已複製。貼到你慣用的 AI 或傳給母語老師，就能得到語序、語域與母語改寫版回饋。');
    } catch { setCopied('瀏覽器不允許複製，請手動選取作文內容。'); }
  };
  return <>
    <VietTelexBar enabled={telexEnabled} onToggle={toggleTelex}
      onInsertChar={ch => (activeField.current ? activeField.current.insert(ch) : saveRaw(text + ch))}
      onApplyTone={key => (activeField.current ? activeField.current.tone(key) : saveRaw(applyToneToEnd(text, key)))} />
    <h3>先改兩個華語學習者高頻錯誤</h3>
    {unit.fixes.map((fix, index) => <TypedItem key={fix.wrong} label="改成正確的句子" model={fix.right} telexEnabled={telexEnabled}
      onRegisterActive={api => { activeField.current = api; }} onScore={() => {}}>
      <p><span className="ms-tag">改錯 {index + 1}</span> <span lang="vi">{fix.wrong}</span></p>
      <details><summary>看提示</summary><p>{fix.why}</p></details>
    </TypedItem>)}
    <h3>寫作任務</h3>
    <p>{unit.write.task}</p>
    <div className="ms-live-checks" aria-label="即時結構要求">
      <span className={liveStats.enough ? 'ms-pill-ok' : 'ms-pill-todo'}>篇幅 {liveStats.count}/{unit.write.minWords}</span>
      <span className={liveStats.accented ? 'ms-pill-ok' : 'ms-pill-todo'}>聲調 {percent(liveStats.accentRatio)}</span>
      {liveStats.checks.map(item => <span key={item.label} className={item.ok ? 'ms-pill-ok' : 'ms-pill-todo'}>{item.ok ? '✓ ' : ''}{item.label}</span>)}
    </div>
    <label className="sf-field">你的文章（可直接用內建 Telex 輸入）
      <textarea ref={areaRef} lang="vi" rows={8} value={text} spellCheck={false} onFocus={registerTextarea} onChange={handleTextarea} />
    </label>
    <div className="sf-actions">
      <button type="button" className="sf-primary" disabled={!text.trim()} onClick={submit}>檢查文章</button>
      <button type="button" disabled={!text.trim()} onClick={copy}><Copy size={16} aria-hidden="true" />複製母語批改提示詞</button>
      <button type="button" aria-expanded={showModel} onClick={() => setShowModel(!showModel)}>{showModel ? '收起並列範文' : '寫完後與範文並列對照'}</button>
    </div>
    <p className="sf-note" role="status">{copied || '草稿只存在這個瀏覽器。'}</p>
    {review && <div className="sf-reference" aria-live="polite">
      <strong>{review.passed ? '結構要求都做到了' : '還可以再補'}</strong>
      <ul className="ms-marks">
        <li>{review.enough ? '✓' : '○'} 篇幅 {review.count} / {unit.write.minWords} 音節</li>
        <li>{review.accented ? '✓' : '○'} 聲調與母音符號完整（{percent(review.accentRatio)}）</li>
        {review.checks.map(item => <li key={item.label}>{item.ok ? '✓' : '○'} {item.label}</li>)}
      </ul>
      {review.copied && <p>這篇和範文幾乎相同。換成你自己的經驗再寫一次。</p>}
      {review.hints.map(hint => <p key={hint}>華語負遷移提醒：{hint}</p>)}
      <p className="sf-note">程式只檢查篇幅、聲調符號、目標句構與 24 項常見華語負遷移；語意自然度請用上方的「複製母語批改提示詞」或請母語老師審閱。</p>
    </div>}
    {showModel && <section className="sf-reference ms-noticing-compare">
      <h3>我的草稿 vs. 參考範文（Noticing 差距比對）</h3>
      <div className="ms-compare-grid">
        <div>
          <span className="ms-tag">你的版本（{liveStats.count} 音節）</span>
          <p lang="vi">{text.trim() || '尚未輸入內容。先寫完初稿再看範文，記憶效果最好。'}</p>
        </div>
        <div>
          <span className="ms-tag">參考範文</span>
          <p lang="vi">{unit.write.model}</p>
          <p className="sf-note">{unit.write.modelZh}</p>
        </div>
      </div>
      <LinePlayer lines={[unit.write.model]} accent={accent} speeds={[0.75, 1, 1.15]} />
    </section>}
  </>;
}

export function ReviewStep({ unit, step = 0, accent, onResult }) {
  const [telexEnabled, setTelexEnabled] = useState(readTelexPref);
  const toggleTelex = next => { setTelexEnabled(next); writeTelexPref(next); };
  const [score, setScore] = useState(null);
  const diffs = useRef({});
  const activeField = useRef(null);
  const [items] = useState(() => {
    const turn = list => [0, 1].map(offset => list[(step * 2 + offset) % list.length]);
    return [
      ...turn(unit.lines).map(line => ({ type: 'listen', model: line.vi, label: '聽寫這一句' })),
      ...turn(unit.chunks.filter(isPlainChunk)).map(chunk => ({ type: 'recall', model: chunk.vi, prompt: chunk.zh, label: '用越語寫出來' })),
      ...unit.fixes.map(fix => ({ type: 'fix', model: fix.right, prompt: fix.wrong, label: '改成正確的句子' })),
    ];
  });
  const [count, add] = useScores(items.length, value => {
    const summary = summarizeDiff(Object.values(diffs.current));
    setScore(value);
    onResult(value, summary);
  });
  return <>
    <p>不看課文，直接回想。平均 {percent(PASS)} 以上，下一次複習會隔得更久（1 → 3 → 7 → 21 → 60 天）。</p>
    <VietTelexBar enabled={telexEnabled} onToggle={toggleTelex}
      onInsertChar={ch => activeField.current?.insert(ch)}
      onApplyTone={key => activeField.current?.tone(key)} />
    {items.map((item, index) => <TypedItem key={index} label={item.label} model={item.model} telexEnabled={telexEnabled}
      onRegisterActive={api => { activeField.current = api; }}
      onScore={res => { diffs.current[index] = res; add(index, res.score); }}>
      {item.type === 'listen' ? <LinePlayer lines={[item.model]} accent={accent} /> : <p lang={item.type === 'fix' ? 'vi' : undefined}><strong>{item.prompt}</strong></p>}
    </TypedItem>)}
    {score === null ? <p className="sf-note">已完成 {count} / {items.length} 題</p>
      : <Outcome score={score} passed={score >= PASS}>{score >= PASS ? '記得很牢，下次間隔會拉長。' : '明天會再安排一次。先回課文把錯的句子聽三遍。'}</Outcome>}
  </>;
}

export function PlacementStep({ items, accent, onDone }) {
  const [index, setIndex] = useState(0);
  const [stageMisses, setStageMisses] = useState(0);
  const [answered, setAnswered] = useState(false);
  const history = useRef([]);
  const item = items[index];
  const last = index === items.length - 1;
  const stageEnd = last || items[index + 1].stage !== item.stage;
  const options = [...item.options.slice(index % 3), ...item.options.slice(0, index % 3), '不確定'];
  const stopHere = stageEnd && stageMisses >= 2;
  const next = () => {
    if (stopHere) onDone(buildPlacementReport(item.stage, history.current));
    else if (last) onDone(buildPlacementReport('c2', history.current));
    else {
      setIndex(index + 1);
      setAnswered(false);
      if (stageEnd) setStageMisses(0);
    }
  };
  return <>
    <p>最多 {items.length} 題（每階段涵蓋聽力、閱讀、語法語用 3 題）。不會就選「不確定」；單一階段答對 2 題以上即晉級，遇到不穩的階段會自動定位起點並產生三軸能力報告。</p>
    <p className="sf-note">目前題目：{STAGE_BY_ID[item.stage].cefr}・{STAGE_BY_ID[item.stage].name}・{PLACEMENT_KIND_LABEL[item.kind] || '綜合'}（第 {index + 1} / {items.length} 題）</p>
    <progress max={items.length} value={index} aria-label="檢測進度" />
    <div key={index}>
      {item.kind === 'listen' && <LinePlayer lines={[item.vi]} accent={accent} />}
      <Choice item={{ ...item, options, answer: item.options[0] }} onAnswer={ok => {
        history.current.push({ stage: item.stage, kind: item.kind, ok });
        setAnswered(true);
        if (!ok) setStageMisses(count => count + 1);
      }} />
      {answered && item.kind === 'listen' && <p lang="vi">{item.vi}</p>}
    </div>
    {answered && <button type="button" className="sf-primary" onClick={next}><Play size={16} aria-hidden="true" />{stopHere || last ? '看檢測報告' : '下一題'}</button>}
  </>;
}
