import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// A text conversion once replaced curly quotes, middots and multiplication signs with '?'.
// These screens are the most visible place the damage showed up.
const FILES = [
  'App.tsx',
  'screens/CheckinScreen.tsx',
  'components/MakeTodayWorkSheet.tsx',
  'utils/checkinHelpers.ts',
  'utils/todaySession.ts',
].map((relative) => path.resolve(__dirname, '..', '..', relative));

describe('UI copy has no encoding artifacts', () => {
  it.each(FILES)('%s uses real punctuation', (file) => {
    const text = fs.readFileSync(file, 'utf-8');

    expect(text).not.toMatch(/[A-Za-z]\?[a-z]/);
    expect(text).not.toMatch(/' {2}\? {2}'/);
    expect(text).not.toMatch(/>\?\s*\{/);
    expect(text).not.toContain("join(' ? ')");
    expect(text).not.toContain("'1 ?'");
    expect(text).not.toContain('?s minimum');
  });

  it('lowers the first number in a dose with a multiplication sign', () => {
    const text = fs.readFileSync(path.resolve(__dirname, '..', 'checkinHelpers.ts'), 'utf-8');

    expect(text).toContain("replace(/^([2-9])\\s*×/, '1 ×')");
    expect(text).not.toContain('\\s*?');
  });
});
