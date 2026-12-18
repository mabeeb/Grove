import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { adminFetch } from '../api';

interface SubtopicDraft {
  id?: string;
  title: string;
  body: string;
}

interface QuizDraft {
  id?: string;
  question: string;
  options: string[];
  answer_index: number;
  explanation: string;
}

export function LessonEditPage() {
  const { lessonId } = useParams();
  const isNew = !lessonId || lessonId === 'new';
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [moduleName, setModuleName] = useState('Foundations');
  const [exerciseIdsText, setExerciseIdsText] = useState('');
  const [subtopics, setSubtopics] = useState<SubtopicDraft[]>([{ title: 'Key idea', body: '' }]);
  const [quiz, setQuiz] = useState<QuizDraft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isNew) return;
    adminFetch<{ lesson: { data: any } }>(`/v1/admin/content/lessons/${lessonId}`)
      .then((res) => {
        const d = res.lesson.data;
        setTitle(d.title || '');
        setModuleName(d.module || 'Foundations');
        setExerciseIdsText((d.exercise_ids || []).join(', '));
        setSubtopics(
          (d.subtopics || []).map((s: any) => ({
            id: s.id,
            title: s.title || '',
            body: s.body || s.summary || '',
          })),
        );
        setQuiz(
          (d.quiz || []).map((q: any) => ({
            id: q.id,
            question: q.question || q.prompt || '',
            options: q.options || ['', ''],
            answer_index: Number(q.answer_index || 0),
            explanation: q.explanation || '',
          })),
        );
      })
      .catch((err: any) => setError(err?.message || 'Could not load lesson.'));
  }, [isNew, lessonId]);

  const handleSave = async (submitForReview: boolean) => {
    setError(null);
    setBusy(true);
    try {
      const payload = {
        id: isNew ? undefined : lessonId,
        title,
        module: moduleName,
        exercise_ids: exerciseIdsText.split(',').map((s) => s.trim()).filter(Boolean),
        subtopics,
        quiz,
      };
      await adminFetch(
        isNew ? '/v1/admin/content/lessons' : `/v1/admin/content/lessons/${lessonId}`,
        {
          method: isNew ? 'POST' : 'PUT',
          body: JSON.stringify({ data: payload, submit_for_review: submitForReview }),
        },
      );
      navigate('/content/lessons');
    } catch (err: any) {
      setError(err?.message || 'Could not save lesson.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isNew ? 'New lesson' : `Edit ${title || lessonId}`}</h1>
          <p className="page-subtitle">Write plain-language lesson parts and optional multiple-choice quiz checks.</p>
        </div>
        <Link to="/content/lessons" className="btn btn-glass">
          Back to lessons
        </Link>
      </div>

      {error && <div className="banner-error">{error}</div>}

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 16 }}>
          <div className="field-group">
            <label className="field-label">Lesson title</label>
            <input className="field-input" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="field-group">
            <label className="field-label">Module</label>
            <input className="field-input" value={moduleName} onChange={(e) => setModuleName(e.target.value)} required />
          </div>
          <div className="field-group">
            <label className="field-label">Related exercise IDs</label>
            <input
              className="field-input"
              placeholder="push-up, squat"
              value={exerciseIdsText}
              onChange={(e) => setExerciseIdsText(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ fontSize: 20 }}>Lesson sections</h2>
          <button
            type="button"
            className="btn btn-glass btn-sm"
            onClick={() => setSubtopics((prev) => [...prev, { title: `Part ${prev.length + 1}`, body: '' }])}
          >
            + Add section
          </button>
        </div>
        {subtopics.map((st, idx) => (
          <div key={idx} style={{ padding: 14, borderRadius: 14, background: 'var(--field)', marginBottom: 12 }}>
            <div style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
              <input
                className="field-input"
                placeholder="Section heading"
                value={st.title}
                onChange={(e) =>
                  setSubtopics((prev) => prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item)))
                }
              />
              {subtopics.length > 1 && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setSubtopics((prev) => prev.filter((_, i) => i !== idx))}
                >
                  Remove
                </button>
              )}
            </div>
            <textarea
              className="field-textarea"
              rows={3}
              placeholder="Section text..."
              value={st.body}
              onChange={(e) =>
                setSubtopics((prev) => prev.map((item, i) => (i === idx ? { ...item, body: e.target.value } : item)))
              }
            />
          </div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ fontSize: 20 }}>Quiz questions</h2>
          <button
            type="button"
            className="btn btn-glass btn-sm"
            onClick={() =>
              setQuiz((prev) => [...prev, { question: '', options: ['', ''], answer_index: 0, explanation: '' }])
            }
          >
            + Add question
          </button>
        </div>
        {quiz.map((q, qIdx) => (
          <div key={qIdx} style={{ padding: 14, borderRadius: 14, background: 'var(--field)', marginBottom: 12 }}>
            <div style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
              <input
                className="field-input"
                placeholder={`Question ${qIdx + 1}`}
                value={q.question}
                onChange={(e) =>
                  setQuiz((prev) => prev.map((item, i) => (i === qIdx ? { ...item, question: e.target.value } : item)))
                }
              />
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => setQuiz((prev) => prev.filter((_, i) => i !== qIdx))}
              >
                Remove
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
              {q.options.map((opt, oIdx) => (
                <div key={oIdx} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="radio"
                    name={`correct-${qIdx}`}
                    checked={q.answer_index === oIdx}
                    onChange={() =>
                      setQuiz((prev) => prev.map((item, i) => (i === qIdx ? { ...item, answer_index: oIdx } : item)))
                    }
                  />
                  <input
                    className="field-input"
                    placeholder={`Option ${oIdx + 1}`}
                    value={opt}
                    onChange={(e) =>
                      setQuiz((prev) =>
                        prev.map((item, i) =>
                          i === qIdx
                            ? { ...item, options: item.options.map((o, j) => (j === oIdx ? e.target.value : o)) }
                            : item,
                        ),
                      )
                    }
                  />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-glass btn-sm"
                onClick={() =>
                  setQuiz((prev) =>
                    prev.map((item, i) => (i === qIdx ? { ...item, options: [...item.options, ''] } : item)),
                  )
                }
              >
                + Option
              </button>
              <input
                className="field-input"
                placeholder="Explanation shown after answering"
                value={q.explanation}
                onChange={(e) =>
                  setQuiz((prev) =>
                    prev.map((item, i) => (i === qIdx ? { ...item, explanation: e.target.value } : item)),
                  )
                }
              />
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button type="button" className="btn btn-glass" disabled={busy} onClick={() => void handleSave(false)}>
          Save as draft
        </button>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void handleSave(true)}>
          {busy ? 'Saving...' : 'Submit for Super admin review'}
        </button>
      </div>
    </div>
  );
}
