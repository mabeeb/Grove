// Lessons carry notes for the people who check them: `[CHECK: ...]`, and sources as [^https://...]. The
// notes are not for readers; the sources are shown as links under the text.
export function lessonText(raw: string): { text: string; sources: string[] } {
  const sources = [...raw.matchAll(/\[\^(https?:\/\/[^\]\s]+)\]/g)].map((m) => m[1]);
  const text = raw
    .replace(/`?\[CHECK[^\]]*\]`?/g, '')
    .replace(/\[\^[^\]]*\]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ +([.,;])/g, '$1')
    .trim();
  return { text, sources: [...new Set(sources)] };
}
