import React, { useEffect, useState } from 'react';
import { AudioLines, Eye, EyeOff, Pause, Volume2 } from 'lucide-react';
import { CORE_VERBS, SKELETON_GROUPS } from '../data/conversationFoundations';
import journeyAudio from '../data/conversationJourneyAudio.json';
import { audioEngine } from '../services/audioEngine';

export function JourneyAudio({ text, accent, id, slow = false, label }) {
  const key = `journey:${id}:${slow ? 'slow' : 'normal'}`;
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => audioEngine.subscribe(state => setPlaying(state.isPlaying && state.activeKey === key)), [key]);
  useEffect(() => () => {
    if (audioEngine.state.activeKey === key) audioEngine.stop();
  }, [key, text, accent]);

  return <span className="journey-audio-control">
    <button type="button" className="journey-button journey-outline journey-audio" aria-label={playing ? `停止${label}` : label} onClick={() => {
      setFailed(false);
      if (playing) audioEngine.stop();
      else audioEngine.speak(text, { accent, key, localFile: journeyAudio[text], rate: slow ? 0.75 : undefined, onError: () => setFailed(true) });
    }}>{playing ? <Pause size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}{playing ? '停止' : label}</button>
    {failed && <span role="status" className="journey-notice">目前無法播放這句語音。</span>}
  </span>;
}

function FocusText({ text, focus }) {
  const index = text.toLocaleLowerCase('vi').indexOf(focus.toLocaleLowerCase('vi'));
  return index < 0 ? text : <>{text.slice(0, index)}<mark>{text.slice(index, index + focus.length)}</mark>{text.slice(index + focus.length)}</>;
}

export function JourneyReading({ scene, accent, onPreview, onPractice }) {
  const [showText, setShowText] = useState(false);
  const [showTranslation, setShowTranslation] = useState(true);
  const [showAnswer, setShowAnswer] = useState(false);
  return <section className="journey-panel journey-study-panel" aria-labelledby="reading-title">
    <span className="journey-kicker">{scene.title}</span>
    <h2 id="reading-title">從情境讀懂一段對話</h2>
    <p>{scene.context} 先想像人物和目的，再從整句判斷發生了什麼。</p>
    {!showText ? <button type="button" className="journey-button journey-primary" onClick={() => { onPreview(); setShowText(true); }}>展開對照短文 <Eye size={17} aria-hidden="true" /></button> : <>
      <div className="journey-reading-tools"><button type="button" className="journey-button journey-outline" aria-pressed={!showTranslation} onClick={() => setShowTranslation(value => !value)}>{showTranslation ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}{showTranslation ? '遮住中文' : '顯示中文'}</button></div>
      <div className="journey-parallel" aria-label="越南語與繁體中文對照">
        <div className="journey-parallel-header"><span>越南語</span>{showTranslation && <span>繁體中文</span>}</div>
        {scene.reading.map(([vi, zh], index) => <div className="journey-parallel-row" key={vi}>
          <div><p lang="vi"><FocusText text={vi} focus={scene.readingFocus} /></p><JourneyAudio id={`${scene.id}:read:${index}`} text={vi} accent={accent} label={`播放第 ${index + 1} 句`} /></div>
          {showTranslation && <p>{zh}</p>}
        </div>)}
      </div>
      <div className="journey-repair">
        <strong>{scene.readingQuestion}</strong>
        <p>{showAnswer ? scene.readingAnswer : '先用自己的話回答，再核對內容。'}</p>
        <button type="button" className="journey-button journey-outline" aria-expanded={showAnswer} onClick={() => setShowAnswer(value => !value)}>{showAnswer ? '收起核對' : '核對理解'}</button>
      </div>
    </>}
    <button type="button" className="journey-text-link" onClick={onPractice}>回到情境練習</button>
  </section>;
}

export function JourneyPatterns({ scene, accent, onPreview, onPractice }) {
  const [slot, setSlot] = useState(0);
  const [started, setStarted] = useState(false);
  const [reflection, setReflection] = useState(false);
  const [prefix, , suffix] = scene.scaffold;
  const sentence = `${prefix ? `${prefix} ` : ''}${scene.options[slot][0]}${suffix}`;
  return <section className="journey-panel journey-study-panel" aria-labelledby="patterns-title">
    <span className="journey-kicker">{scene.title}</span>
    <h2 id="patterns-title">留住句型，換一個條件</h2>
    <p>每次只換一個地方，聽一遍，再把整句說出來。</p>
    {!started ? <button type="button" className="journey-button journey-primary" onClick={() => { onPreview(); setStarted(true); }}>展開句型工作台 <AudioLines size={17} aria-hidden="true" /></button> : <>
      <div className="journey-model"><p lang="vi">{prefix}{prefix && ' '}<mark>{scene.options[slot][0]}</mark>{suffix}</p><JourneyAudio id={`${scene.id}:pattern:${slot}`} text={sentence} accent={accent} label="播放例句" /></div>
      <div className="journey-options" role="group" aria-label="替換語塊">
        {scene.options.map(([vi, zh], index) => <button type="button" className="journey-button journey-outline" aria-pressed={index === slot} onClick={() => setSlot(index)} key={vi}><span lang="vi">{vi}</span><span>{zh}</span></button>)}
      </div>
      <div className="journey-repair">
        <strong>試著用一句中文解釋 <span lang="vi">{scene.readingFocus}</span> 在句子裡的作用。</strong>
        {reflection && <p>{scene.feedback}</p>}
        <button type="button" className="journey-button journey-outline" aria-expanded={reflection} onClick={() => setReflection(value => !value)}>{reflection ? '收起提示' : '我想過了，核對句型'}</button>
      </div>
    </>}
    <details className="journey-details journey-reference">
      <summary>50 個句型骨架詞與 20 個核心動詞</summary>
      {[...SKELETON_GROUPS, { title: '核心動詞', entries: CORE_VERBS }].map(group => <div key={group.title}>
        <h3>{group.title}</h3>
        <dl>{group.entries.map(([vi, zh, example]) => <div key={vi}><dt lang="vi">{vi}</dt><dd>{zh}<span lang="vi">{example}</span></dd></div>)}</dl>
      </div>)}
    </details>
    <button type="button" className="journey-text-link" onClick={onPractice}>回到情境練習</button>
  </section>;
}
