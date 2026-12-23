import React, { createContext, useContext, useState, useEffect } from 'react';

export const LanguageContext = createContext();

export const translations = {
  zh: {
    brandName: '越語學習通',
    brandSub: 'Chào Việt Nam!',
    subsystemZh: '用中文學越文 (台越深度對照)',
    subsystemEn: 'Learn via English (Global Track)',
    switchSubsystem: '切換子系統',
    currentTrackBadge: '🇹🇼 中文學越文 (台越深度對照 · 含漢越音)',
    northAccent: '北越 (河內)',
    southAccent: '南越 (胡志明)',
    accentPref: '口音切換',
    streak: '連續打卡',
    days: '天',
    xp: 'XP',
    fontSize: '字體',
    sizeSmall: '小 (88%)',
    sizeNormal: '中 (100%)',
    sizeLarge: '大 (114%)',
    sizeXLarge: '特大 (128%)',
    sizeXXLarge: '超大 (144%)',
    lightTheme: '日照清朗',
    sepiaTheme: '護眼暖調',
    darkTheme: '曜石深邃',
    readingSettings: '閱讀偏好與版面設定',
    zoomIn: '放大字體',
    zoomOut: '縮小字體',
    tabs: {
      path: '學習首頁',
      mastery: '從零到近母語',
      session: '越語練習室',
      sentences: '越語短句練習',
      library: '教材庫',
      listen: '越語隨身聽',
      ultra: '交錯練習教練',
      quest: '🎮 Duolingo 闖關',
      topics: '7大情境深造',
      fasttrack: '7天生活速成',
      science: '科學方法研究',
      emergency: '生活急救錦囊',
      alphabet: '字母與聲調',
      accent: '方言補充',
      shopping: '數字與貨幣',
      conversation: '情境會話',
      dialogvideo: '生活會話與發音影片',
      songs: '越南歌曲',
      phrases: '實用短句速查',
      flashcards: '間隔記憶閃卡',
      grammar: '語法與拼句',
      hanviet: '漢越音詞根',
      pronoun: '稱謂推算器',
      quiz: 'iVPT 測驗',
      shadowing: 'AI 跟讀評分',
      sentence: '句子重組特訓',
      tonegame: '聲調聽力特訓',
      business: '商務出差',
      macropol: '越南政經',
      // Navigation group labels
      groupDaily: '🗣️ 日常速成',
      groupTopics: '🌟 情境商務',
      groupMacro: '🏛️ 政經',
      groupFastTrack: '⚡ 速成',
      groupBusiness: '💼 商務',
      groupBasics: '🔤 基礎',
      groupConversation: '💬 會話',
      groupPractice: '🎯 練習',
      groupAdvanced: '📚 進階',
      groupScience: '🔬 科學',
    },
    common: {
      listen: '播放發音',
      listenSlow: '慢速朗讀',
      listenNorth: '北越音朗讀',
      listenSouth: '南越音朗讀',
      listenPitch: '聲調音高合成',
      meaning: '釋義',
      example: '例句 / 單字',
      hint: '學習提示',
      ipa: '國際音標 (IPA)',
      rule: '發音/語法規則',
      practice: '開始練習',
      submit: '提交答案',
      reset: '重新整理',
      next: '下一題',
      prev: '上一題',
      finish: '完成測驗',
      result: '測驗結果',
      score: '得分',
      correct: '回答正確！',
      wrong: '回答錯誤，請再試一次',
      explanation: '解析與說明',
      category: '分類',
      searchPlaceholder: '搜尋單字、句子或中文意思...',
      filterAll: '全部顯示',
      mastered: '已掌握',
      unmastered: '需複習',
      cardFlipHint: '點擊卡片翻面查看釋義與例句'
    }
  },
  en: {
    brandName: 'VietMaster Pro',
    brandSub: 'Chào Việt Nam!',
    subsystemZh: 'Learn via Chinese (Han-Viet Mode)',
    subsystemEn: 'Learn via English (Global Track)',
    switchSubsystem: 'Switch Track',
    currentTrackBadge: '🌐 Learn Vietnamese via English (Global Track)',
    northAccent: 'North (Hanoi)',
    southAccent: 'South (HCMC)',
    accentPref: 'Accent Mode',
    streak: 'Daily Streak',
    days: 'days',
    xp: 'XP',
    fontSize: 'Font',
    sizeSmall: 'S (88%)',
    sizeNormal: 'M (100%)',
    sizeLarge: 'L (114%)',
    sizeXLarge: 'XL (128%)',
    sizeXXLarge: 'XXL (144%)',
    lightTheme: 'Daylight',
    sepiaTheme: 'Warm Sepia',
    darkTheme: 'Obsidian',
    readingSettings: 'Display & Reading Settings',
    zoomIn: 'Increase Font',
    zoomOut: 'Decrease Font',
    tabs: {
      path: 'Learning Home',
      sentences: 'Vietnamese Sentence Practice',
      mastery: 'Zero to Near-Native',
      session: 'Practice Studio',
      library: 'Library',
      listen: 'Audio Studio',
      ultra: 'Ultralearning Coach',
      quest: '🎮 Duolingo Quest',
      topics: '7 Situations',
      fasttrack: '7-Day Fast-Track',
      science: 'Science & SLA',
      emergency: 'Survival Audio Kit',
      alphabet: 'Alphabet & Tones',
      accent: 'Dialect Notes',
      shopping: 'Numbers & VND',
      conversation: 'Situational Dialogues',
      dialogvideo: 'Dialogue Videos',
      songs: 'Vietnamese Songs',
      phrases: 'Essential Phrases',
      flashcards: 'SRS Flashcards',
      grammar: 'Grammar & Builder',
      hanviet: 'Sino-Viet Roots',
      pronoun: 'Kinship & Pronouns',
      quiz: 'iVPT / CEFR Exams',
      shadowing: 'AI Shadowing',
      sentence: 'Sentence Builder',
      tonegame: 'Tone Mastery',
      business: 'Business Hub',
      macropol: 'Vietnam Politics & Economy',
      // Navigation group labels
      groupDaily: '🗣️ Daily Fluency',
      groupTopics: '🌟 Scenarios & Biz',
      groupMacro: '🏛️ Macro',
      groupFastTrack: '⚡ Fast-Track',
      groupBusiness: '💼 Business',
      groupBasics: '🔤 Basics',
      groupConversation: '💬 Conversation',
      groupPractice: '🎯 Practice',
      groupAdvanced: '📚 Advanced',
      groupScience: '🔬 Science',
    },
    common: {
      listen: 'Play Audio',
      listenSlow: 'Slow Audio',
      listenNorth: 'Northern Audio',
      listenSouth: 'Southern Audio',
      listenPitch: 'Tone Pitch Synth',
      meaning: 'Meaning',
      example: 'Example / Word',
      hint: 'Learning Hint',
      ipa: 'IPA Phonetics',
      rule: 'Rule & Notes',
      practice: 'Practice Now',
      submit: 'Submit Answer',
      reset: 'Reset',
      next: 'Next Question',
      prev: 'Previous',
      finish: 'Finish Quiz',
      result: 'Quiz Result',
      score: 'Score',
      correct: 'Correct!',
      wrong: 'Incorrect, please try again.',
      explanation: 'Explanation',
      category: 'Category',
      searchPlaceholder: 'Search words, sentences, or English meanings...',
      filterAll: 'Show All',
      mastered: 'Mastered',
      unmastered: 'Need Review',
      cardFlipHint: 'Click card to flip and view details'
    }
  }
};

export const LanguageProvider = ({ children }) => {
  const [learningMode, setLearningMode] = useState(() => {
    const saved = localStorage.getItem('viet_learning_subsystem');
    return saved === 'en' ? 'en' : 'zh';
  });

  useEffect(() => {
    localStorage.setItem('viet_learning_subsystem', learningMode);
  }, [learningMode]);

  const toggleLearningMode = (mode) => {
    if (typeof mode === 'string' && (mode === 'zh' || mode === 'en')) {
      setLearningMode(mode);
    } else {
      setLearningMode(prev => (prev === 'zh' ? 'en' : 'zh'));
    }
  };

  const t = (path) => {
    const keys = path.split('.');
    let current = translations[learningMode];
    for (const key of keys) {
      if (current && current[key] !== undefined) {
        current = current[key];
      } else {
        let fallback = translations.zh;
        for (const fbKey of keys) {
          if (fallback && fallback[fbKey] !== undefined) {
            fallback = fallback[fbKey];
          } else {
            return path;
          }
        }
        return fallback;
      }
    }
    return current;
  };

  const loc = (obj, field) => {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    if (typeof field !== 'string') return '';
    
    if (learningMode === 'en') {
      if (field.endsWith('Zh')) {
        const enField = field.slice(0, -2) + 'En';
        if (obj[enField] !== undefined && obj[enField] !== null && obj[enField] !== '') {
          return obj[enField];
        }
      }
      const enKey = `${field}En`;
      if (obj[enKey] !== undefined && obj[enKey] !== null && obj[enKey] !== '') {
        return obj[enKey];
      }
    }

    if (field.endsWith('En')) {
      const zhField = field.slice(0, -2) + 'Zh';
      if (obj[zhField] !== undefined && obj[zhField] !== null && obj[zhField] !== '') {
        return obj[zhField];
      }
    }

    const zhKey = `${field}Zh`;
    if (obj[zhKey] !== undefined && obj[zhKey] !== null && obj[zhKey] !== '') {
      return obj[zhKey];
    }

    if (obj[field] !== undefined && obj[field] !== null && obj[field] !== '') {
      return obj[field];
    }

    return '';
  };

  return (
    <LanguageContext.Provider value={{ learningMode, setLearningMode, toggleLearningMode, t, loc }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);

