import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { adminFetch } from '../api';

const AREAS = [
  'neck', 'shoulders', 'upper_back', 'lower_back', 'chest', 'arms_elbows', 'wrists',
  'core', 'hips', 'glutes', 'thighs', 'knees', 'calves_shins', 'ankles_feet',
];
const CATEGORIES = ['strength', 'cardio', 'balance', 'mobility'];
const GROUPS = ['warmup', 'cardio', 'push', 'pull', 'arms', 'back', 'squat', 'lunge', 'hinge', 'calf', 'core', 'balance', 'mobility', 'hips'];
const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];
const POSITIONS = ['standing', 'seated', 'inclined', 'plank', 'kneeling', 'all_fours', 'face_down', 'on_back', 'side_lying'];
const FORMATS = ['reps', 'per_side_reps', 'timed', 'per_side_timed', 'intervals'];
const EQUIPMENT_LIST = ['wall', 'table_or_counter', 'sturdy_chair', 'stable_step', 'backpack', 'doorway'];

export function ExerciseEditPage() {
  const { exerciseId } = useParams();
  const isNew = !exerciseId || exerciseId === 'new';
  const navigate = useNavigate();

  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('strength');
  const [roles, setRoles] = useState<string[]>(['main']);
  const [group, setGroup] = useState('push');
  const [family, setFamily] = useState('');
  const [rank, setRank] = useState('');
  const [difficulty, setDifficulty] = useState('beginner');
  const [primary, setPrimary] = useState<string[]>(['chest']);
  const [position, setPosition] = useState('standing');
  const [balance, setBalance] = useState('low');
  const [balanceSupported, setBalanceSupported] = useState('');
  const [impact, setImpact] = useState('low');
  const [noise, setNoise] = useState('quiet');
  const [space, setSpace] = useState('small');
  const [equipment, setEquipment] = useState<string[]>([]);
  const [format, setFormat] = useState('reps');
  const [seatedOk, setSeatedOk] = useState(false);
  const [seatedVersion, setSeatedVersion] = useState('');
  const [cautionsText, setCautionsText] = useState('Move slowly with steady breathing.');
  const [mediaIdsText, setMediaIdsText] = useState('');

  const [problems, setProblems] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isNew) return;
    adminFetch<{ exercise: { data: any } }>(`/v1/admin/content/exercises/${exerciseId}`)
      .then((res) => {
        const d = res.exercise.data;
        setId(d.id || '');
        setName(d.name || '');
        setCategory(d.category || 'strength');
        setRoles(d.roles || ['main']);
        setGroup(d.group || 'push');
        setFamily(d.family || '');
        setRank(d.rank != null ? String(d.rank) : '');
        setDifficulty(d.difficulty || 'beginner');
        setPrimary(d.primary || []);
        setPosition(d.position || 'standing');
        setBalance(d.balance || 'low');
        setBalanceSupported(d.balance_supported || '');
        setImpact(d.impact || 'low');
        setNoise(d.noise || 'quiet');
        setSpace(d.space || 'small');
        setEquipment(d.equipment || []);
        setFormat(d.format || 'reps');
        setSeatedOk(Boolean(d.seated_ok));
        setSeatedVersion(d.seated_version || '');
        setCautionsText((d.cautions || []).join('\n'));
        setMediaIdsText((d.media_ids || []).join(', '));
      })
      .catch((err: any) => setError(err?.message || 'Could not load exercise.'));
  }, [isNew, exerciseId]);

  const toggleItem = (list: string[], val: string, setter: (v: string[]) => void) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const handleSave = async (submitForReview: boolean) => {
    setError(null);
    setProblems([]);
    setBusy(true);
    try {
      const payload = {
        id: isNew ? id.trim() || undefined : exerciseId,
        name,
        category,
        roles,
        group,
        family: family.trim() || null,
        rank: family.trim() && rank ? Number(rank) : null,
        difficulty,
        primary,
        secondary: {},
        position,
        balance,
        balance_supported: balance === 'low' ? null : balanceSupported || null,
        impact,
        noise,
        space,
        equipment,
        format,
        seated_ok: seatedOk,
        seated_version: seatedVersion.trim() || null,
        cautions: cautionsText.split('\n').map((s) => s.trim()).filter(Boolean),
        media_ids: mediaIdsText.split(',').map((s) => s.trim()).filter(Boolean),
      };
      await adminFetch(
        isNew ? '/v1/admin/content/exercises' : `/v1/admin/content/exercises/${exerciseId}`,
        {
          method: isNew ? 'POST' : 'PUT',
          body: JSON.stringify({ data: payload, submit_for_review: submitForReview }),
        },
      );
      navigate('/content/exercises');
    } catch (err: any) {
      setError(err?.message || 'Could not save exercise.');
      setProblems(err?.problems || []);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isNew ? 'New exercise' : `Edit ${name || exerciseId}`}</h1>
          <p className="page-subtitle">
            Validated automatically against Grove library safety &amp; coverage rules before saving or submitting.
          </p>
        </div>
        <Link to="/content/exercises" className="btn btn-glass">
          Back to exercises
        </Link>
      </div>

      {error && (
        <div className="banner-error">
          <div>{error}</div>
          {problems.length > 0 && (
            <ul style={{ margin: '8px 0 0 18px', padding: 0 }}>
              {problems.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="card">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="field-group">
            <label className="field-label">Exercise name</label>
            <input className="field-input" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="field-group">
            <label className="field-label">Slug ID {isNew ? '(optional, auto-generated from name)' : '(locked)'}</label>
            <input className="field-input" value={id} onChange={(e) => setId(e.target.value)} disabled={!isNew} />
          </div>

          <div className="field-group">
            <label className="field-label">Category</label>
            <select className="field-select" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label">Movement group</label>
            <select className="field-select" value={group} onChange={(e) => setGroup(e.target.value)}>
              {GROUPS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label">Difficulty</label>
            <select className="field-select" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label">Position</label>
            <select className="field-select" value={position} onChange={(e) => setPosition(e.target.value)}>
              {POSITIONS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label">Format</label>
            <select className="field-select" value={format} onChange={(e) => setFormat(e.target.value)}>
              {FORMATS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <label className="field-label">Balance / Supported balance</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <select className="field-select" value={balance} onChange={(e) => setBalance(e.target.value)}>
                <option value="low">low</option>
                <option value="medium">medium</option>
                <option value="high">high</option>
              </select>
              <select className="field-select" value={balanceSupported} onChange={(e) => setBalanceSupported(e.target.value)}>
                <option value="">No support option</option>
                <option value="low">low (supported)</option>
                <option value="medium">medium (supported)</option>
              </select>
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Impact / Noise / Space</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <select className="field-select" value={impact} onChange={(e) => setImpact(e.target.value)}>
                <option value="low">low impact</option>
                <option value="high">high impact</option>
              </select>
              <select className="field-select" value={noise} onChange={(e) => setNoise(e.target.value)}>
                <option value="quiet">quiet</option>
                <option value="some">some noise</option>
                <option value="loud">loud</option>
              </select>
              <select className="field-select" value={space} onChange={(e) => setSpace(e.target.value)}>
                <option value="small">small</option>
                <option value="room">room</option>
                <option value="outdoor">outdoor</option>
              </select>
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Progression family &amp; rank (optional)</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="field-input" placeholder="Family (e.g. push_up)" value={family} onChange={(e) => setFamily(e.target.value)} />
              <input className="field-input" placeholder="Rank (1, 2...)" style={{ width: 120 }} value={rank} onChange={(e) => setRank(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label">Session roles</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {['warmup', 'main', 'cooldown'].map((r) => (
              <button
                type="button"
                key={r}
                className={`chip ${roles.includes(r) ? 'active' : ''}`}
                onClick={() => toggleItem(roles, r, setRoles)}
              >
                {roles.includes(r) ? '✓ ' : '+ '}{r}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <label className="field-label">Primary body areas</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {AREAS.map((a) => (
              <button
                type="button"
                key={a}
                className={`chip ${primary.includes(a) ? 'active' : ''}`}
                onClick={() => toggleItem(primary, a, setPrimary)}
              >
                {primary.includes(a) ? '✓ ' : '+ '}{a}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <label className="field-label">Household equipment needed</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {EQUIPMENT_LIST.map((eq) => (
              <button
                type="button"
                key={eq}
                className={`chip ${equipment.includes(eq) ? 'active' : ''}`}
                onClick={() => toggleItem(equipment, eq, setEquipment)}
              >
                {equipment.includes(eq) ? '✓ ' : '+ '}{eq}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="field-group">
            <label className="field-label">Seated option</label>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input type="checkbox" checked={seatedOk} onChange={(e) => setSeatedOk(e.target.checked)} />
                <span>Seated OK</span>
              </label>
              <input
                className="field-input"
                placeholder="Seated version exercise ID (optional)"
                value={seatedVersion}
                onChange={(e) => setSeatedVersion(e.target.value)}
              />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">Attached media IDs (comma-separated)</label>
            <input
              className="field-input"
              placeholder="med_abc123..."
              value={mediaIdsText}
              onChange={(e) => setMediaIdsText(e.target.value)}
            />
          </div>
        </div>

        <div className="field-group">
          <label className="field-label">Form cautions (one per line, at least 1 required)</label>
          <textarea
            className="field-textarea"
            rows={3}
            value={cautionsText}
            onChange={(e) => setCautionsText(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
          <button type="button" className="btn btn-glass" disabled={busy} onClick={() => void handleSave(false)}>
            Save as draft
          </button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void handleSave(true)}>
            {busy ? 'Saving...' : 'Submit for Super admin review'}
          </button>
        </div>
      </div>
    </div>
  );
}
