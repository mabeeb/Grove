const PAIRS = new Set(['arms_elbows', 'calves_shins', 'ankles_feet']);

/** A stored name such as `in_review` or `arms_elbows`, as people read it: "In review", "Arms and elbows". */
export const plain = (id: string) => {
  const words = id.replace(/_/g, PAIRS.has(id) ? ' and ' : ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};
