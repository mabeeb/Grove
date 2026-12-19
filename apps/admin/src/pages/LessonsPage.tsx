import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AskModal, type Question } from '../components/AskModal';
import { adminFetch } from '../api';
import { plain } from '../words';
import { useAdminAuth } from '../authContext';

interface LessonRow {
  id: string;
  title: string;
  module: string;
  status: string;
  review_note: string | null;
  data: { subtopics?: any[]; quiz?: any[] };
}

export function LessonsPage() {
  const { staff, hasPerm } = useAdminAuth();
  const isSuperAdmin = Boolean(staff?.roles?.some((r) => r.id === 'super_admin'));

  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);

  const load = async () => {
    try {
      const res = await adminFetch<{ lessons: LessonRow[] }>('/v1/admin/content/lessons');
      setLessons(res.lessons);
    } catch (err: any) {
      setError(err?.message || 'Could not load lessons.');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleReview = (id: string, decision: 'approve' | 'reject' | 'pause') => {
    if (decision !== 'reject') { void review(id, decision, ''); return; }
    setQuestion({ title: 'Send back to the editor', label: 'Note for the editor (optional)', button: 'Send back', onAnswer: (note) => void review(id, decision, note) });
  };

  const review = async (id: string, decision: 'approve' | 'reject' | 'pause', note: string) => {
    setError(null);
    setInfo(null);
    try {
      await adminFetch(`/v1/admin/content/lessons/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision, note }),
      });
      setInfo(`Updated lesson ${id} (${decision}).`);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Review failed.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Lessons &amp; quizzes</h1>
          <p className="page-subtitle">Manage bite-size movement lessons, subtopics, and quiz questions.</p>
        </div>
        {hasPerm('content.edit') && (
          <Link to="/content/lessons/new" className="btn btn-primary">
            + New lesson
          </Link>
        )}
      </div>

      {error && <div className="banner-error">{error}</div>}
      {info && <div className="banner-info">{info}</div>}

      <div className="card card-flush">
        <table className="table rows">
          <thead>
            <tr>
              <th>Lesson</th>
              <th>Module</th>
              <th>Subtopics / Quiz</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {lessons.map((les) => (
              <tr key={les.id}>
                <td>
                  <div style={{ fontWeight: 600 }}>{les.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink2)' }}>{les.id}</div>
                  {les.review_note && les.status === 'draft' && (
                    <div style={{ fontSize: 12, color: 'var(--warning)', marginTop: 4 }}>
                      Review note: {les.review_note}
                    </div>
                  )}
                </td>
                <td>{les.module}</td>
                <td style={{ fontSize: 13, color: 'var(--ink2)' }}>
                  {(les.data.subtopics || []).length} parts · {(les.data.quiz || []).length} questions
                </td>
                <td>
                  <span className={`pill ${les.status === 'published' ? '' : les.status === 'in_review' ? 'pill-warning' : 'pill-neutral'}`}>
                    {plain(les.status)}
                  </span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'inline-flex', gap: 8 }}>
                    {hasPerm('content.edit') && (
                      <Link to={`/content/lessons/${les.id}`} className="btn btn-glass btn-sm">
                        Edit
                      </Link>
                    )}
                    {isSuperAdmin && les.status === 'in_review' && (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => void handleReview(les.id, 'approve')}
                        >
                          Approve &amp; publish
                        </button>
                        <button
                          type="button"
                          className="btn btn-glass btn-sm"
                          onClick={() => void handleReview(les.id, 'reject')}
                        >
                          Send back
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <AskModal question={question} onClose={() => setQuestion(null)} />
    </div>
  );
}
