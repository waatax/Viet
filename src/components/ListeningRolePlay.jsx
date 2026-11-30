import React, { useEffect, useRef, useState } from 'react';
import { Check, Eye, Mic, Play, RotateCcw, Volume2 } from 'lucide-react';
import { audioEngine } from '../services/audioEngine';

export default function ListeningRolePlay({ lesson, speed, index, onIndexChange, headingRef, onChallenge }) {
  const [revealed, setRevealed] = useState(false);
  const focusNext = useRef(false);
  const modelRef = useRef(null);
  const line = lesson.lines[index];
  const learnerTurn = lesson.roleTurns.includes(index);
  const previous = lesson.lines[index - 1];

  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    headingRef.current?.focus();
  }, [index, headingRef]);

  useEffect(() => {
    if (revealed && learnerTurn) modelRef.current?.focus();
  }, [revealed, learnerTurn]);

  function move(nextIndex) {
    audioEngine.stop();
    setRevealed(false);
    focusNext.current = true;
    onIndexChange(nextIndex);
  }

  function replay(text) {
    audioEngine.speak(text, { lang: 'vi', rate: speed, accent: 'north' });
  }

  if (!line) return <div className="listen-stage listen-role">
    <div className="listen-role-complete"><Check size={27} /></div>
    <h3 ref={headingRef} tabIndex={-1}>角色練習完成</h3>
    <p>{lesson.task}</p>
    <div className="listen-actions">
      <button className="listen-primary" onClick={onChallenge}>開始聽力與情境評量</button>
      <button onClick={() => move(0)}><RotateCcw size={17} /> 重演對話</button>
    </div>
  </div>;

  return <div className="listen-stage listen-role">
    <div className="listen-role-meta">
      <span className={'listen-role-badge' + (learnerTurn ? ' is-learner' : '')}>{learnerTurn ? <Mic size={16} /> : <Volume2 size={16} />}{learnerTurn ? 'A · 你' : 'B · 對方'}</span>
      <span>第 {index + 1} / {lesson.lines.length} 句</span>
    </div>
    <progress value={index + 1} max={lesson.lines.length} aria-label="對話進度" />
    <div className="listen-role-card">
      <h3 ref={headingRef} tabIndex={-1}>{learnerTurn ? '輪到你接話' : '先聽對方怎麼說'}</h3>
      {learnerTurn ? <>
        <p className="listen-role-prompt">{line.zh}</p>
        {revealed ? <>
          <div className="listen-role-model" ref={modelRef} tabIndex={-1}><span>越文示範</span><p lang="vi">{line.viet}</p></div>
          <div className="listen-actions">
            <button className="listen-primary" onClick={() => move(index + 1)}>下一句</button>
            <button onClick={() => replay(line.viet)}><Play size={17} /> 聽示範</button>
          </div>
        </> : <>
          <p className="listen-muted">根據中文提示，先試著用越語說一次。</p>
          <div className="listen-actions">
            <button className="listen-primary" onClick={() => setRevealed(true)}><Eye size={17} /> 打開示範核對</button>
            {previous && <button onClick={() => replay(previous.viet)}><Play size={17} /> 重聽對方上一句</button>}
          </div>
        </>}
      </> : <>
        <div className="listen-actions">
          <button className="listen-primary" onClick={() => replay(line.viet)}><Play size={17} /> 聽對方說</button>
          <button aria-expanded={revealed} onClick={() => setRevealed(!revealed)}><Eye size={17} /> {revealed ? '遮住字幕' : '看對方字幕'}</button>
          <button onClick={() => move(index + 1)}>{index + 1 === lesson.lines.length ? '完成對話' : '輪到我回答'}</button>
        </div>
        {revealed && <div className="listen-role-model"><p lang="vi">{line.viet}</p><p>{line.zh}</p></div>}
      </>}
    </div>
    <small className="listen-muted">自我核對時，先看有沒有把意思說清楚，再聽關鍵詞的聲調。</small>
  </div>;
}
