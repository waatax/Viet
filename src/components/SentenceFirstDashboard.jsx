import React, { useState } from 'react';
import { ArrowRight, BarChart3, Check, Flame } from 'lucide-react';
import { SENTENCE_BY_ID, SENTENCE_CATEGORIES } from '../data/sentenceFirst.js';
import { SKILLS } from '../services/sentenceFirstProgress.js';
import { SENTENCE_DIALOGUES } from '../data/sentenceFirstDialogues.js';

const accuracy = stat => stat.checked ? Math.round(stat.correct / stat.checked * 100) + '%' : '尚無資料';

export default function SentenceFirstDashboard({ stats, state, onPlan, onPractice }) {
  const [window, setWindow] = useState(7);
  const trend = stats.trend.slice(-window);
  const highest = Math.max(1, ...trend.map(item => item.attempts || 0));
  const weakest = Object.entries(stats.skills).filter(([, value]) => value.checked >= 3)
    .sort((a, b) => a[1].correct / a[1].checked - b[1].correct / b[1].checked)[0];
  const scenes = SENTENCE_DIALOGUES.filter(item => state.scenes[item.id]);
  return <div className="sf-dashboard">
    <div className="sf-stat-grid">
      {[['核心 30 句', stats.core], ['生活 300 句', stats.daily]].map(([title, value]) => <section key={title}>
        <h3>{title}</h3><strong>{value.complete} / {value.total}</strong><span>句已通過至少一項能力檢核</span>
        <progress value={value.complete} max={value.total} aria-label={title + '完成度'} />
        <p>已掌握 {value.mastered} 句・待養成 {value.total - value.mastered} 句</p>
      </section>)}
      <section><h3>學習習慣</h3><strong><Flame size={21} aria-hidden="true" /> {stats.streak} 天</strong>
        <p>Lv. {stats.level} ・ {stats.xp} XP</p>
        <p>累積 {Math.floor(stats.seconds / 60)} 分鐘・單日最多 {stats.best} 次作答</p>
      </section>
    </div>
    <p className="sf-note">掌握代表同一句的閱讀理解與中文轉越語間隔皆達 14 天。其他能力個別追蹤。</p>
    <section className="sf-block">
      <h3>下一步</h3>
      <p>{stats.due.length ? `有 ${stats.due.length} 項能力今天可複習，先練答錯的項目。`
        : weakest ? `目前可優先加強「${SKILLS[weakest[0]]}」。` : '可以先練核心句型，建立自己的能力紀錄。'}</p>
      <button className="sf-primary" type="button" onClick={onPlan}>開始今日練習 <ArrowRight size={17} aria-hidden="true" /></button>
      {stats.due.length > 0 && <details>
        <summary>查看到期項目</summary>
        <ul className="sf-shelf">{stats.due.map(item => <li key={item.id + item.skill}>
          <button type="button" onClick={() => onPractice(item)}>
            <strong>{SENTENCE_BY_ID[item.id].zh}</strong>
            <span>{SKILLS[item.skill]}{item.missed ? '・上次需重練' : ''}</span>
          </button>
        </li>)}</ul>
      </details>}
      {stats.mistakes.length > 0 && <details>
        <summary>錯題複習（{stats.mistakes.length}）</summary>
        <ul className="sf-shelf">{stats.mistakes.map(item => <li key={item.id + item.skill}>
          <button type="button" onClick={() => onPractice(item)}>
            <strong>{SENTENCE_BY_ID[item.id].zh}</strong><span>{SKILLS[item.skill]}</span>
          </button>
        </li>)}</ul>
      </details>}
    </section>
    <section className="sf-block">
      <h3>各能力紀錄</h3>
      <dl className="sf-skill-grid">{Object.entries(stats.skills).map(([id, item]) => <div key={id}>
        <dt>{SKILLS[id]}</dt><dd>{item.attempts} 次練習・{accuracy(item)}{item.checked > 0 && ' 相符／記得'}</dd>
      </div>)}</dl>
      <p className="sf-note">閃卡納入自評。口說紀錄含自行跟讀，文字相符率僅納入有辨識文字的送出。</p>
    </section>
    <section className="sf-block">
      <h3><BarChart3 size={20} aria-hidden="true" /> 近 {window} 天活動</h3>
      <div className="sf-actions" aria-label="選擇日期區間">
        {[7, 30].map(days => <button type="button" key={days} aria-pressed={window === days} onClick={() => setWindow(days)}>{days} 天</button>)}
      </div>
      <div className="sf-chart" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${window}, minmax(0, 1fr))` }}>
        {trend.map(item => <span key={item.date} style={{ height: `${Math.max(2, (item.attempts || 0) / highest * 100)}%` }}
          title={item.date + '・' + (item.attempts || 0) + ' 次練習'} />)}
      </div>
      <div className="sf-dates"><span>{trend[0].date}</span><span>{trend.at(-1).date}</span></div>
      <details><summary>讀取每日數字</summary><dl className="sf-skill-grid">
        {trend.map(item => <div key={item.date}><dt>{item.date}</dt><dd>{item.attempts || 0} 次・{Math.round((item.seconds || 0) / 60)} 分</dd></div>)}
      </dl></details>
    </section>
    <section className="sf-block">
      <h3>情境熟悉度</h3>
      <div className="sf-category-grid">{SENTENCE_CATEGORIES.map(item => {
        const value = stats.categories[item.id];
        return <div key={item.id}>
          <span>{item.title}</span><progress aria-label={item.title} value={value.mastered} max={value.total} />
          <small>已練 {value.complete} ・ 掌握 {value.mastered} / {value.total}</small>
        </div>;
      })}</div>
      {scenes.length > 0 && <ul className="sf-done-scenes">{scenes.map(scene => <li key={scene.id}><Check size={17} aria-hidden="true" />{scene.title} {state.scenes[scene.id]} 次</li>)}</ul>}
    </section>
  </div>;
}
