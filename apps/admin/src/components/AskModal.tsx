import React, { useEffect, useState } from 'react';

export interface Question { title: string; label: string; button: string; least?: number; onAnswer: (text: string) => void }

/** Asks for a few words inside the page, instead of the browser's own pop-up. */
export function AskModal({ question, onClose }: { question: Question | null; onClose: () => void }) {
  const [words, setWords] = useState('');
  useEffect(() => { setWords(''); }, [question]);
  useEffect(() => {
    if (!question) return undefined;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [question, onClose]);
  if (!question) return null;
  return (
    <div className="modal-backdrop">
      <div className="modal-card" role="dialog" aria-modal="true" aria-label={question.title}>
        <h3 style={{ fontSize: 22, marginBottom: 12 }}>{question.title}</h3>
        <form onSubmit={(e) => { e.preventDefault(); question.onAnswer(words.trim()); onClose(); }}>
          <div className="field-group">
            <label className="field-label" htmlFor="ask-words">{question.label}</label>
            <textarea id="ask-words" className="field-input" rows={3} maxLength={500} value={words} onChange={(e) => setWords(e.target.value)} autoFocus />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-glass" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={words.trim().length < (question.least ?? 0)}>{question.button}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
