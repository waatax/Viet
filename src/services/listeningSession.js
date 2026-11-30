import { DialogueSequencer } from './dialoguePlayback';
let sequencer;
const BOOKMARK = 'viet_listening_bookmark_v1';
export function readListeningBookmark() {
  try {
    const saved = JSON.parse(localStorage.getItem(BOOKMARK));
    if (!saved || typeof saved.lessonId !== 'string' || !Number.isInteger(saved.index) || saved.index < 0) return null;
    return { lessonId: saved.lessonId, index: saved.index, mode: saved.mode === 'vi-only' ? 'vi-only' : 'vi-zh' };
  } catch { return null; }
}
export function playListeningLesson(lesson, { fromIndex = 0, mode = 'vi-zh', single = false, hidden = mode === 'vi-only' } = {}) {
  sequencer ??= new DialogueSequencer(state => {
    if (state.index >= 0) {
      try { localStorage.setItem(BOOKMARK, JSON.stringify({ lessonId: sequencer.ctx.lessonId, index: state.index, mode: state.mode })); } catch { /* Playback works without storage. */ }
    }
  });
  const ctx = { title: lesson.title, module: lesson.kind, lessonId: lesson.id, nativeLang: 'zh', accent: 'north', hideTranscript: hidden, onComplete: null };
  if (single) {
    sequencer.updateContext(ctx);
    sequencer.setLines(lesson.lines);
    sequencer.playSingleLine(fromIndex, mode);
  } else sequencer.start({ ...ctx, lines: lesson.lines, fromIndex, mode });
  return sequencer;
}
