import React, { lazy, Suspense, useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, Compass, RotateCcw, Search } from 'lucide-react';
import { ALL_MATERIALS_CATALOG, LEARNING_PILLARS, STAGE_FILTERS } from '../data/completeLearningCatalog.js';
import { SKILL_NAMES } from '../data/mastery/stages.js';
import { collectSiteLearningState } from '../services/unifiedLearningHub.js';
import '../styles/conversation-journey.css';

const HomeLearningHub = lazy(() => import('./HomeLearningHub'));
const LearningPathModule = lazy(() => import('./LearningPathModule').then(module => ({ default: module.LearningPathModule })));
const RecallLab = lazy(() => import('./RecallLab'));

export default function JourneyLibrary({ onNavigate, onStartStudy, onOpenSearch, ...pathProps }) {
  const [pillar, setPillar] = useState('all');
  const [stage, setStage] = useState('all');
  const [query, setQuery] = useState('');
  const [legacyTool, setLegacyTool] = useState(null);

  const site = collectSiteLearningState();
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_MATERIALS_CATALOG.filter(item => {
      if (pillar !== 'all' && item.pillar !== pillar) return false;
      if (stage !== 'all' && !item.stages.includes(stage)) return false;
      if (q && ![item.title, item.stageLabel, item.purpose, ...item.steps].some(field => field.toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });
  }, [pillar, stage, query]);

  return (
    <div className="journey journey-library">
      <header className="journey-library-heading">
        <div>
          <h1>全站教材完整學習指南</h1>
          <p>將全站 {ALL_MATERIALS_CATALOG.length} 套教材依程度與目標整合：每份教材都附適用階段、3 步完整練法與主線銜接，不再迷失在零散單元裡。</p>
        </div>
        <div className="journey-actions">
          <button type="button" className="journey-button journey-primary" onClick={() => onNavigate('mastery', { view: 'materials' })}>
            <Compass size={18} aria-hidden="true" />外部書影音總方案
          </button>
          <button type="button" className="journey-button journey-outline" onClick={() => onOpenSearch()}>
            <Search size={18} aria-hidden="true" />搜尋全站內容
          </button>
        </div>
      </header>

      {site.dueQueue.length > 0 && (
        <section className="journey-panel journey-lib-due" aria-label="全站待複習清單">
          <h2>今日優先清空（共 {site.totalDue} 項到期複習）</h2>
          <div className="journey-due-strip">
            {site.dueQueue.map(item => (
              <button type="button" key={item.id} className="journey-button journey-outline" onClick={() => onNavigate(item.tab, item.destination)}>
                <RotateCcw size={15} aria-hidden="true" />
                <span>{item.label}（{item.count} {item.unitText}）</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="journey-panel journey-lib-controls" aria-label="篩選教材">
        <div className="journey-filter-group" role="group" aria-label="按學習面向篩選">
          {LEARNING_PILLARS.map(item => (
            <button type="button" key={item.id} className="journey-button journey-outline" aria-pressed={pillar === item.id} onClick={() => setPillar(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
        <div className="journey-filter-row">
          <div className="journey-filter-group" role="group" aria-label="按適用階段篩選">
            {STAGE_FILTERS.map(item => (
              <button type="button" key={item.id} className="journey-button journey-outline" aria-pressed={stage === item.id} onClick={() => setStage(item.id)}>
                {item.label}
              </button>
            ))}
          </div>
          <label className="journey-video-search">
            <Search size={16} aria-hidden="true" />
            <input type="search" value={query} placeholder="篩選教材、用途或練法…" aria-label="篩選教材" onChange={event => setQuery(event.target.value)} />
          </label>
        </div>
      </section>

      <div className="journey-material-grid">
        {filtered.map(item => {
          const progressText = site.moduleProgress[item.id];
          return (
            <article className="journey-panel journey-material-card" key={item.id}>
              <div className="journey-material-tags">
                <span className="journey-meta-pill">{item.stageLabel}</span>
                <span className="journey-meta-pill">{item.skills.map(skill => SKILL_NAMES[skill]).join('・')}</span>
                <span className="journey-meta-muted">{item.time}</span>
              </div>
              <h2>{item.title}</h2>
              <p>{item.purpose}</p>
              {progressText && <p className="journey-progress-pill">目前紀錄：{progressText}</p>}
              <details className="journey-details">
                <summary>怎麼練才算完整學會（3 步）</summary>
                <ol className="journey-step-list">
                  {item.steps.map(step => <li key={step}>{step}</li>)}
                </ol>
              </details>
              <div className="journey-actions">
                <button type="button" className="journey-button journey-primary" onClick={() => onNavigate(item.id)}>
                  開始學習 <ArrowRight size={16} aria-hidden="true" />
                </button>
                {item.id !== 'mastery' && (
                  <button type="button" className="journey-text-link" onClick={() => onNavigate('mastery', { unit: item.nextUnit, view: 'listen' })}>
                    接主線：{item.nextLabel}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {filtered.length === 0 && <p className="journey-panel">找不到符合條件的教材，請改選其他階段或清空關鍵字。</p>}

      {/* Single collapsed drawer for legacy extras (replaces duplicated multi-drawer navigation) */}
      <div className="journey-library-tools" aria-label="更多進階檢視工具">
        <div className="journey-panel journey-library-drawer">
          <button type="button" aria-expanded={Boolean(legacyTool)} onClick={() => setLegacyTool(prev => (prev ? null : 'knowledge'))}>
            <span>進階檢視：200 知識點星空盤與完整課綱工具</span>
            <ChevronDown size={18} aria-hidden="true" />
          </button>
          {legacyTool && (
            <div className="journey-legacy-inner">
              <div className="journey-actions">
                <button type="button" className="journey-button journey-outline" aria-pressed={legacyTool === 'knowledge'} onClick={() => setLegacyTool('knowledge')}>200 知識星空與隨堂練</button>
                <button type="button" className="journey-button journey-outline" aria-pressed={legacyTool === 'courses'} onClick={() => setLegacyTool('courses')}>完整課綱總表</button>
              </div>
              <Suspense fallback={<p role="status">正在讀取教材…</p>}>
                {legacyTool === 'knowledge'
                  ? <><RecallLab unit="path" accent={pathProps.selectedAccent} /><HomeLearningHub onNavigate={onNavigate} onStartStudy={onStartStudy} onOpenSearch={onOpenSearch} /></>
                  : <LearningPathModule {...pathProps} setActiveTab={onNavigate} />}
              </Suspense>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
