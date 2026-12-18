import React, { useEffect, useState } from 'react';
import { ADMIN_API_BASE, adminFetch, getAdminToken } from '../api';
import { useAdminAuth } from '../authContext';

interface MediaItem {
  id: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  url: string;
  alt_text: string;
  exercise_id: string | null;
  uploaded_by: string | null;
  created_at: number;
}

export function MediaPage() {
  const { hasPerm } = useAdminAuth();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [altText, setAltText] = useState('');
  const [exerciseId, setExerciseId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await adminFetch<{ media: MediaItem[] }>('/v1/admin/content/media');
      setItems(res.media);
    } catch (err: any) {
      setError(err?.message || 'Could not load media.');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('alt_text', altText);
      form.append('exercise_id', exerciseId);

      const token = getAdminToken();
      const res = await fetch(`${ADMIN_API_BASE}/v1/admin/content/media`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.detail?.message || 'Upload failed.');
      }
      setInfo(`Uploaded ${data.media.filename} (${data.media.id}).`);
      setFile(null);
      setAltText('');
      setExerciseId('');
      await load();
    } catch (err: any) {
      setError(err?.message || 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Media</h1>
          <p className="page-subtitle">Upload exercise photos and short demonstration loops (JPG, PNG, WebP, GIF, MP4, WebM).</p>
        </div>
      </div>

      {error && <div className="banner-error">{error}</div>}
      {info && <div className="banner-info">{info}</div>}

      {hasPerm('media.upload') && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 20, marginBottom: 14 }}>Upload media</h2>
          <form onSubmit={handleUpload} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label">File (max 25 MB)</label>
              <input
                type="file"
                className="field-input"
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                required
              />
            </div>
            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label">Alt text (screen readers)</label>
              <input
                className="field-input"
                placeholder="Hands shoulder-width on wall"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
              />
            </div>
            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label">Linked exercise ID (optional)</label>
              <input
                className="field-input"
                placeholder="wall-push-up"
                value={exerciseId}
                onChange={(e) => setExerciseId(e.target.value)}
              />
            </div>
            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" disabled={busy || !file}>
                {busy ? 'Uploading...' : 'Upload file'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card card-flush">
        <table className="table">
          <thead>
            <tr>
              <th>Preview</th>
              <th>File / ID</th>
              <th>Exercise</th>
              <th>Size</th>
              <th>Uploaded by</th>
            </tr>
          </thead>
          <tbody>
            {items.map((m) => (
              <tr key={m.id}>
                <td style={{ width: 92 }}>
                  {m.mime_type.startsWith('image/') ? (
                    <img
                      src={`${ADMIN_API_BASE}${m.url}`}
                      alt={m.alt_text || m.filename}
                      style={{ width: 64, height: 48, objectFit: 'cover', borderRadius: 10 }}
                    />
                  ) : (
                    <span className="pill pill-neutral">Video</span>
                  )}
                </td>
                <td>
                  <div style={{ fontWeight: 600 }}>{m.filename}</div>
                  <div style={{ fontSize: 12, color: 'var(--primary-dark)' }}>{m.id}</div>
                </td>
                <td>{m.exercise_id || '—'}</td>
                <td style={{ fontSize: 13, color: 'var(--ink2)' }}>{Math.max(1, Math.round(m.size_bytes / 1024))} KB</td>
                <td style={{ fontSize: 13, color: 'var(--ink2)' }}>{m.uploaded_by || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
