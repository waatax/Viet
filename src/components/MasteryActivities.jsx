import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Mic, Play, Square, Volume2, X } from 'lucide-react';
import modelAudio from '../data/mastery/audio.json';
import { isPlainChunk } from '../data/mastery/course.js';
import { STAGE_BY_ID } from '../data/mastery/stages.js';
import { compareText, feedbackPrompt, PASS, reviewWriting } from '../services/masteryEngine.js';
import { audioEngine } from '../services/audioEngine';

const DRAFTS = 'viet_mastery_drafts';
const percent = value => `${Math.round(value * 100)}%`;
const KIND_TEXT = { ok: '正確', tone: '聲調不同', mark: '母音或 đ 不同', wrong: '用字不同', missing: '漏掉', extra: '多出來' };

/** Plays one or many lines. Only the player that started the audio shows progress. */
export function LinePlayer({ lines, accent, label = '播放', children }) {
  const [at, setAt] = useState(-1);
  const [failed, setFailed] = useState(false);
  const run = useRef(0);
  const active = useRef(false);
  const key = React.useId();
  const halt = () => { run.current += 1; active.current = false; setAt(-1); };
  useEffect(() => {
    const offStop = audioEngine.onStop(halt);
    const off = audioEngine.subscribe(state => { if (state.isPlaying && !String(state.activeKey).startsWith(key)) halt(); });
    return () => { offStop(); off(); if (active.current) audioEngine.stop(); };
  }, [key]);
  const start = rate => {
    audioEngine.stop();
    setFailed(false);
    const token = run.current += 1;
    active.current = true;
    const step = index => {
      if (run.current !== token) return;
      if (index >= lines.length) { active.current = false; setAt(-1); return; }
      setAt(index);
      audioEngine.speak(lines[index], {
        key: `${key}${index}`, accent, rate, localFile: modelAudio[lines[index]],
        onEnd: () => step(index + 1),
        onError: () => { if (run.current === token) { active.current = false; setFailed(true); setAt(-1); } },
      });
    };
    step(0);
  };
  const playing = at >= 0;
  return <div className="ms-player">
    <div className="sf-actions">
      <button type="button" onClick={() => start(1)}><Volume2 size={17} aria-hidden="true" />{label}</button>
      <button type="button" onClick={() => start(0.75)}>慢速</button>
      {playing && <button type="button" onClick={() => { audioEngine.stop(); halt(); }}><Square size={14} aria-hidden="true" />停止</button>}
      {children}
    </div>
    <span role="status" className="sf-note">{failed ? '這段音檔目前無法播放，請確認網路後再試。' : playing && lines.length > 1 ? `第 ${at + 1} / ${lines.length} 句` : ''}</span>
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

function TypedItem({ label, model, onScore, children }) {
  const [value, setValue] = useState('');
  const [result, setResult] = useState(null);
  const submit = event => {
    event.preventDefault();
    const next = compareText(model, value);
    setResult(next);
    // The first answer counts. Later attempts are for practice.
    if (!result) onScore(next.score);
  };
  return <form className="ms-item" onSubmit={submit}>
    {children}
    <label className="sf-field">{label}
      <input lang="vi" value={value} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={event => setValue(event.target.value)} />
    </label>
    <button type="submit" disabled={!value.trim()}>{result ? '再對一次' : '對答案'}</button>
    {result && <div aria-live="polite"><strong>{percent(result.score)} 相符</strong><Diff result={result} /></div>}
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
  const [score, setScore] = useState(null);
  const [count, add] = useScores(lines.length, value => { setScore(value); onResult(value, value >= PASS); });
  return <>
    <p>先完整聽兩遍，不看文字，抓「誰、在哪、發生什麼」。再做聽寫，連聲調一起寫。</p>
    <LinePlayer lines={unit.lines.map(line => line.vi)} accent={accent} label="聽全文" />
    <ol className="ms-list">{lines.map((line, index) => <li key={line.vi}>
      <TypedItem label={`聽寫 ${index + 1}`} model={line.vi} onScore={value => add(index, value)}>
        <LinePlayer lines={[line.vi]} accent={accent} />
      </TypedItem>
    </li>)}</ol>
    {score === null ? <p className="sf-note">已完成 {count} / {lines.length} 句。平均 {percent(PASS)} 通過，每句以第一次作答計分。</p>
      : <Outcome score={score} passed={score >= PASS}>{score >= PASS ? '接著讀課文，確認剛才聽到的內容。' : '看哪一類錯誤最多：聲調錯就慢速重聽，用字錯就先讀課文再回來。'}</Outcome>}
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
  const [score, setScore] = useState(null);
  const total = unit.questions.length;
  const pass = value => value >= 0.65;
  const [, add] = useScores(total, value => { setScore(value); onResult(value, pass(value)); });
  return <>
    <p>先不看翻譯讀一遍，做完理解題，再打開中文核對。</p>
    <LinePlayer lines={unit.lines.map(line => line.vi)} accent={accent} label="聽全文">
      <button type="button" aria-pressed={zh} onClick={() => setZh(!zh)}>{zh ? '隱藏中文' : '顯示中文'}</button>
    </LinePlayer>
    <ol className="ms-text">{unit.lines.map(line => <li key={line.vi}>
      <button type="button" aria-label="播放這句" onClick={() => audioEngine.speak(line.vi, { accent, localFile: modelAudio[line.vi] })}><Volume2 size={16} aria-hidden="true" /></button>
      <div><p lang="vi">{line.speaker && <b>{line.speaker}：</b>}{line.vi}</p>{zh && <p className="sf-note">{line.zh}</p>}</div>
    </li>)}</ol>
    <h3>理解檢查</h3>
    {unit.questions.map((item, index) => <Choice key={item.prompt} item={item} onAnswer={ok => add(index, Number(ok))} />)}
    {score !== null && <Outcome score={score} passed={pass(score)}>{pass(score) ? '把下面的語塊整組記起來，說和寫都會用到。' : '回到課文找出每題的根據，再重做一次。'}</Outcome>}
    <h3>整組記的語塊</h3>
    <dl className="ms-chunks">{unit.chunks.map(chunk => <div key={chunk.vi}>
      <dt lang="vi">{chunk.vi}{isPlainChunk(chunk) && <button type="button" aria-label={`播放 ${chunk.vi}`} onClick={() => audioEngine.speak(chunk.vi, { accent, localFile: modelAudio[chunk.vi] })}><Volume2 size={15} aria-hidden="true" /></button>}</dt>
      <dd>{chunk.zh}{chunk.note && <small>{chunk.note}</small>}</dd>
    </div>)}</dl>
    <section className="sf-reference"><h3>{unit.focus.title}</h3><ul className="ms-points">{unit.focus.points.map(point => <li key={point}>{point}</li>)}</ul></section>
  </>;
}

const ROUNDS = [1, 0.75, 0.5];
const SELF = ['重點都說到了', '全程沒有看稿或切換中文', '聽錄音時，每個字的聲調聽得出來', '第三輪比第一輪順'];

export function SpeakStep({ unit, accent, onResult }) {
  const seconds = STAGE_BY_ID[unit.stage].speakSeconds;
  const [left, setLeft] = useState(null);
  const [takes, setTakes] = useState([]);
  const [notice, setNotice] = useState('');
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
        const url = URL.createObjectURL(new Blob(parts, { type: recorder.mimeType }));
        urls.current.push(url);
        setTakes(list => [...list, url]);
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
  const running = left !== null;
  return <>
    <p>同一個內容說三輪，時間一輪比一輪短。第一輪求完整，第三輪求流暢。</p>
    <section className="sf-reference"><h3>{unit.speak.task}</h3>
      <p>可以用上：{unit.speak.cues.map(cue => <span className="ms-cue" lang="vi" key={cue}>{cue}</span>)}</p></section>
    <LinePlayer lines={unit.lines.map(line => line.vi)} accent={accent} label="先聽示範節奏" />
    <div className="sf-actions">
      {running ? <button type="button" className="sf-primary" onClick={finish} disabled={session.current.timer === -1}><Square size={15} aria-hidden="true" />說完了（剩 {left} 秒）</button>
        : <button type="button" className="sf-primary" onClick={start} disabled={takes.length >= 9}><Mic size={17} aria-hidden="true" />{takes.length < 3 ? `第 ${takes.length + 1} 輪・${Math.round(seconds * ROUNDS[round])} 秒` : '再錄一輪'}</button>}
    </div>
    <p className="sf-note" role="status">{notice || '錄音只留在這個頁面，離開就會消失，不會上傳。'}</p>
    {takes.some(Boolean) && <ol className="ms-takes">{takes.map((url, index) => url && <li key={url}>第 {index + 1} 輪 <audio controls src={url} aria-label={`第 ${index + 1} 輪錄音`} /></li>)}</ol>}
    {takes.length >= 3 && <fieldset className="ms-item"><legend>聽完自己的錄音，誠實勾選</legend>
      {SELF.map((label, index) => <label className="ms-check" key={label}><input type="checkbox" checked={Boolean(marks[index])}
        onChange={() => setMarks(list => SELF.map((_, at) => (at === index ? !list[at] : Boolean(list[at]))))} />{label}</label>)}
      <button type="button" className="sf-primary" onClick={() => {
        const value = marks.filter(Boolean).length / SELF.length;
        setScore(value);
        onResult(value, value >= 0.75);
      }}>記錄這次口說</button>
    </fieldset>}
    {score !== null && <Outcome score={score} passed={score >= 0.75}>這是自我評量。每個月找一位母語者或老師聽一次錄音，才能校正自己聽不出來的問題。</Outcome>}
  </>;
}

const readDrafts = () => { try { return JSON.parse(localStorage.getItem(DRAFTS)) || {}; } catch { return {}; } };

export function WriteStep({ unit, accent, onResult }) {
  const [text, setText] = useState(() => readDrafts()[unit.id] || '');
  const [review, setReview] = useState(null);
  const [copied, setCopied] = useState('');
  const [showModel, setShowModel] = useState(false);
  const save = value => {
    setText(value);
    setReview(null);
    try { localStorage.setItem(DRAFTS, JSON.stringify({ ...readDrafts(), [unit.id]: value })); } catch { /* Writing still works. */ }
  };
  const submit = () => {
    const next = reviewWriting(unit, text);
    setReview(next);
    onResult(next.score, next.passed);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(feedbackPrompt(unit, text));
      setCopied('已複製。貼到你慣用的 AI 或傳給老師，就能得到逐句回饋。');
    } catch { setCopied('瀏覽器不允許複製，請手動選取作文內容。'); }
  };
  return <>
    <h3>先改兩個常見錯誤</h3>
    {unit.fixes.map((fix, index) => <TypedItem key={fix.wrong} label="改成正確的句子" model={fix.right} onScore={() => {}}>
      <p><span className="ms-tag">改錯 {index + 1}</span> <span lang="vi">{fix.wrong}</span></p>
      <details><summary>看提示</summary><p>{fix.why}</p></details>
    </TypedItem>)}
    <h3>寫作任務</h3>
    <p>{unit.write.task}</p>
    <label className="sf-field">你的文章（至少 {unit.write.minWords} 個音節）
      <textarea lang="vi" rows={8} value={text} spellCheck={false} onChange={event => save(event.target.value)} /></label>
    <div className="sf-actions">
      <button type="button" className="sf-primary" disabled={!text.trim()} onClick={submit}>檢查文章</button>
      <button type="button" disabled={!text.trim()} onClick={copy}><Copy size={16} aria-hidden="true" />複製批改提示詞</button>
      <button type="button" aria-expanded={showModel} onClick={() => setShowModel(!showModel)}>{showModel ? '收起範文' : '寫完後看範文'}</button>
    </div>
    <p className="sf-note" role="status">{copied || '草稿只存在這個瀏覽器。'}</p>
    {review && <div className="sf-reference" aria-live="polite">
      <strong>{review.passed ? '結構要求都做到了' : '還可以再補'}</strong>
      <ul className="ms-marks">
        <li>{review.enough ? '✓' : '○'} 篇幅 {review.count} / {unit.write.minWords} 音節</li>
        <li>{review.accented ? '✓' : '○'} 聲調與母音符號完整</li>
        {review.checks.map(item => <li key={item.label}>{item.ok ? '✓' : '○'} {item.label}</li>)}
      </ul>
      {review.copied && <p>這篇和範文幾乎相同。換成你自己的經驗再寫一次。</p>}
      {review.hints.map(hint => <p key={hint}>留意：{hint}</p>)}
      <p className="sf-note">這裡只檢查看得見的結構，無法判斷語意是否自然。請再用上面的提示詞，或請母語者看過。</p>
    </div>}
    {showModel && <section className="sf-reference"><h3>參考範文</h3><p lang="vi">{unit.write.model}</p><p className="sf-note">{unit.write.modelZh}</p>
      <LinePlayer lines={[unit.write.model]} accent={accent} /></section>}
  </>;
}

export function ReviewStep({ unit, step = 0, accent, onResult }) {
  const [score, setScore] = useState(null);
  const [items] = useState(() => {
    const turn = list => [0, 1].map(offset => list[(step * 2 + offset) % list.length]);
    return [
      ...turn(unit.lines).map(line => ({ type: 'listen', model: line.vi, label: '聽寫這一句' })),
      ...turn(unit.chunks.filter(isPlainChunk)).map(chunk => ({ type: 'recall', model: chunk.vi, prompt: chunk.zh, label: '用越語寫出來' })),
      ...unit.fixes.map(fix => ({ type: 'fix', model: fix.right, prompt: fix.wrong, label: '改成正確的句子' })),
    ];
  });
  const [count, add] = useScores(items.length, value => { setScore(value); onResult(value); });
  return <>
    <p>不看課文，直接回想。平均 {percent(PASS)} 以上，下一次複習會隔得更久。</p>
    {items.map((item, index) => <TypedItem key={index} label={item.label} model={item.model} onScore={value => add(index, value)}>
      {item.type === 'listen' ? <LinePlayer lines={[item.model]} accent={accent} /> : <p lang={item.type === 'fix' ? 'vi' : undefined}><strong>{item.prompt}</strong></p>}
    </TypedItem>)}
    {score === null ? <p className="sf-note">已完成 {count} / {items.length} 題</p>
      : <Outcome score={score} passed={score >= PASS}>{score >= PASS ? '記得很牢，下次間隔會拉長。' : '明天會再安排一次。先回課文把錯的句子聽三遍。'}</Outcome>}
  </>;
}

export function PlacementStep({ items, accent, onDone }) {
  const [index, setIndex] = useState(0);
  const [missed, setMissed] = useState(false);
  const [answered, setAnswered] = useState(false);
  const item = items[index];
  const last = index === items.length - 1;
  const stageEnd = last || items[index + 1].stage !== item.stage;
  const options = [...item.options.slice(index % 3), ...item.options.slice(0, index % 3), '不確定'];
  const next = () => {
    if (stageEnd && missed) onDone(item.stage);
    else if (last) onDone('c2');
    else { setIndex(index + 1); setAnswered(false); if (stageEnd) setMissed(false); }
  };
  return <>
    <p>最多 {items.length} 題，由淺入深。不會就選「不確定」，遇到不穩的階段就停。</p>
    <progress max={items.length} value={index} aria-label="檢測進度" />
    <div key={index}>
      {item.kind === 'listen' && <LinePlayer lines={[item.vi]} accent={accent} />}
      <Choice item={{ ...item, options, answer: item.options[0] }} onAnswer={ok => { setAnswered(true); if (!ok) setMissed(true); }} />
      {answered && item.kind === 'listen' && <p lang="vi">{item.vi}</p>}
    </div>
    {answered && <button type="button" className="sf-primary" onClick={next}><Play size={16} aria-hidden="true" />{stageEnd && missed || last ? '看結果' : '下一題'}</button>}
  </>;
}
