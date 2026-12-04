import React, { useState, useEffect } from 'react';
import { Award, ArrowRight, Sparkles, CheckCircle2, RotateCcw, Compass, ArrowUpRight, Flame } from 'lucide-react';
import { audioEngine } from '../services/audioEngine';
import { useLanguage } from '../context/LanguageContext';

export const ModuleMilestoneCard = ({
  currentModuleId,
  moduleTitleZh,
  moduleTitleEn,
  nextModuleId,
  nextModuleTitleZh,
  nextModuleTitleEn,
  relatedModules = [],
  summaryHighlights = [],
  bonusXp = 30,
  setActiveTab,
  updateUserStats
}) => {
  const { learningMode, t } = useLanguage();

  const storageKey = `viet_milestone_${currentModuleId}`;
  const [claimed, setClaimed] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return false;
      const today = new Date().toDateString();
      return saved === today;
    } catch {
      return false;
    }
  });

  const handleClaimXp = () => {
    if (claimed) return;
    audioEngine.playHaptic('success');
    audioEngine.playLevelUpFanfare();
    
    if (updateUserStats) {
      updateUserStats({
        type: 'ADD_XP',
        payload: bonusXp,
        moduleId: currentModuleId
      });
    }

    try {
      const today = new Date().toDateString();
      localStorage.setItem(storageKey, today);
    } catch {}

    setClaimed(true);
  };

  const handleGoNext = () => {
    audioEngine.playHaptic('tap');
    if (setActiveTab && nextModuleId) {
      setActiveTab(nextModuleId);
    }
  };

  const handleGoRelated = (id) => {
    audioEngine.playHaptic('tap');
    if (setActiveTab && id) {
      setActiveTab(id);
    }
  };

  const moduleTitle = learningMode === 'zh' ? moduleTitleZh : (moduleTitleEn || moduleTitleZh);
  const nextTitle = learningMode === 'zh' ? nextModuleTitleZh : (nextModuleTitleEn || nextModuleTitleZh);

  return (
    <section className="module-milestone-section mm-card">
      <div className="mm-accent" aria-hidden="true" />

      <header className="mm-head">
        <div className="mm-head-title">
          <div className="mm-trophy" aria-hidden="true"><Award size={24} strokeWidth={2.2} /></div>
          <div>
            <div className="mm-eyebrow">
              <Sparkles size={13} /> {learningMode === 'zh' ? '單元學習里程碑達成' : 'Unit Milestone Achieved'}
            </div>
            <h3 className="mm-title">
              {learningMode === 'zh' ? `恭喜完成「${moduleTitle}」章節學習！` : `Congratulations on completing ${moduleTitle}!`}
            </h3>
          </div>
        </div>

        <button type="button" className={`mm-claim ${claimed ? 'is-claimed' : ''}`} onClick={handleClaimXp} disabled={claimed}>
          {claimed ? (
            <>
              <CheckCircle2 size={16} />
              <span>{learningMode === 'zh' ? `今日里程碑已領取 (+${bonusXp} XP)` : `Today's +${bonusXp} XP Claimed`}</span>
            </>
          ) : (
            <>
              <Flame size={16} />
              <span>{learningMode === 'zh' ? `領取通關獎勵 (+${bonusXp} XP)` : `Claim Milestone Reward (+${bonusXp} XP)`}</span>
            </>
          )}
        </button>
      </header>

      {summaryHighlights.length > 0 && (
        <div className="mm-takeaways">
          <strong>💡 {learningMode === 'zh' ? '本章關鍵認知沉澱' : 'Key Knowledge Takeaways'}</strong>
          <ul>
            {summaryHighlights.map((highlight, idx) => (
              <li key={idx}>{highlight}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mm-grid">
        {nextModuleId && (
          <div className="mm-next">
            <div>
              <span className="mm-chip mm-chip-accent">
                <Compass size={12} /> {learningMode === 'zh' ? '認知體系推薦下一步' : 'Recommended Next Step'}
              </span>
              <h4>{nextTitle}</h4>
              <p>
                {learningMode === 'zh'
                  ? '將剛才學到的知識立即投入實戰強化，形成永久長期記憶連結。'
                  : 'Immediately apply what you just learned to lock in long-term memory.'}
              </p>
            </div>
            <button type="button" className="mm-next-btn" onClick={handleGoNext}>
              <span>{learningMode === 'zh' ? `進入「${nextTitle}」` : `Continue to ${nextTitle}`}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        )}

        {relatedModules.length > 0 && (
          <div className="mm-related">
            <div>
              <span className="mm-chip">
                <RotateCcw size={12} /> {learningMode === 'zh' ? '相關交叉練習模組' : 'Related Cross-Training'}
              </span>
              <h4>{learningMode === 'zh' ? '多元深化訓練' : 'Deepen Your Skills'}</h4>
            </div>
            <div className="mm-related-list">
              {relatedModules.map((rel) => (
                <button type="button" key={rel.id} className="mm-related-btn" onClick={() => handleGoRelated(rel.id)}>
                  <span className="mm-related-ico" aria-hidden="true">{rel.icon || '📌'}</span>
                  <span className="mm-related-text">
                    <strong>{learningMode === 'zh' ? rel.titleZh : (rel.titleEn || rel.titleZh)}</strong>
                    {rel.descZh && <small>{learningMode === 'zh' ? rel.descZh : (rel.descEn || rel.descZh)}</small>}
                  </span>
                  <ArrowUpRight size={15} className="mm-related-arrow" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default ModuleMilestoneCard;
