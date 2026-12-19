import React, { forwardRef, useEffect, useId, useState } from 'react';

/** A password box: always starts empty, the browser isn't asked to fill it in or remember it, and "Show"
 *  lets people see what they typed. It hides again when the box is emptied or the window is left. */
export const PasswordField = forwardRef<HTMLInputElement, { label: string; value: string; onChange: (value: string) => void; autoFocus?: boolean }>(
  function PasswordField({ label, value, onChange, autoFocus }, ref) {
    const id = useId();
    const [shown, setShown] = useState(false);
    useEffect(() => { if (!value) setShown(false); }, [value]);
    useEffect(() => {
      const hide = () => { if (document.hidden) setShown(false); };
      document.addEventListener('visibilitychange', hide);
      return () => document.removeEventListener('visibilitychange', hide);
    }, []);
    return (
      <div className="field-group">
        <label className="field-label" htmlFor={id}>{label}</label>
        <div className="password-box">
          <input
            ref={ref} id={id} className="field-input" type={shown ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} required autoFocus={autoFocus}
            autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} data-1p-ignore data-lpignore="true" data-bwignore="true"
          />
          <button type="button" className="password-eye" aria-label={shown ? 'Hide password' : 'Show password'} aria-pressed={shown} onMouseDown={(e) => e.preventDefault()} onClick={() => setShown((s) => !s)}>
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />{shown ? <path d="M4 20 20 4" /> : null}</svg>
          </button>
        </div>
      </div>
    );
  },
);
