import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronDown, Compass } from 'lucide-react';
import { MATERIAL_BY_ID } from '../data/completeLearningCatalog.js';
import { SKILL_NAMES } from '../data/mastery/stages.js';
import { loadModuleStudyLog, markModuleStudied } from '../services/unifiedLearningHub.js';
import './CompleteStudyBar.css';

/**
 * Compact 1-line study companion shown on learning modules so every side material
 * clearly shows its stage, 3-step complete study guide, self check-in, and link back to the Mastery spine.
 */
export default function CompleteStudyBar({ moduleId, onNavigate }) {
  const material = MATERIAL_BY_ID[moduleId];
  const [open, setOpen] = useState(false);
  const [studyCount, setStudyCount] = useState(() => loadModuleStudyLog()[moduleId]?.count || 0);
  const [justMarked, setJustMarked] = useState(false);

  if (!material || moduleId === 'mastery') return null;

  const markDone = () => {
    const next = markModuleStudied(moduleId);
    setStudyCount(next[moduleId]?.count || studyCount + 1);
    setJustMarked(true);
  };

  return (
    <aside className="csb-bar" aria-label="本教材完整學習引導">
      <div className="csb-row">
        <div className="csb-meta">
          <span className="csb-badge">{material.stageLabel}</span>
          <span className="csb-skills">{material.skills.map(skill => SKILL_NAMES[skill]).join('・')}</span>
          <span className="csb-purpose">{material.purpose}</span>
        </div>
        <div className="csb-actions">
          <button type="button" className="csb-btn" aria-expanded={open} onClick={() => setOpen(value => !value)}>
            <Compass size={15} aria-hidden="true" />
            <span>{open ? '收起練法' : '完整練法'}</span>
            <ChevronDown size={14} className={open ? 'csb-rotated' : ''} aria-hidden="true" />
          </button>
          <button type="button" className="csb-btn csb-bridge" onClick={() => onNavigate('mastery', { unit: material.nextUnit, view: 'listen' })}>
            <span>接主線：{material.nextLabel}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      {open && (
        <div className="csb-panel">
          <ol className="csb-steps">
            {material.steps.map((step, index) => <li key={step}><span>{index + 1}</span><p>{step}</p></li>)}
          </ol>
          <div className="csb-footer">
            <button type="button" className="csb-checkin" onClick={markDone}>
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>{justMarked ? `已記錄完成（累計 ${studyCount} 次）` : studyCount > 0 ? `記錄本次練完（已練 ${studyCount} 次）` : '標記本次已練完'}</span>
            </button>
            <button type="button" className="csb-link" onClick={() => onNavigate('library')}>回全站教材指南</button>
          </div>
        </div>
      )}
    </aside>
  );
}
