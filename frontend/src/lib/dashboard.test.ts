import { heroSummary } from './dashboard';

const text = (won: number, due: number) => {
  const s = heroSummary(won, due);
  return `${s.before}${s.emphasis}${s.after}`;
};

describe('heroSummary (spec 3.4)', () => {
  it('handles none, one, and several deals won and tasks due with no exclamation marks', () => {
    expect(text(0, 0)).toBe('Nothing due today.');
    expect(text(0, 1)).toBe('One follow-up needs you.');
    expect(text(0, 3)).toBe('Three follow-ups need you.');
    expect(text(1, 0)).toBe('One deal won today. Nothing due today.');
    expect(text(2, 0)).toBe('Two deals won today. Nothing due today.');
    expect(text(1, 1)).toBe('One deal won today. One follow-up needs you.');
    expect(text(2, 3)).toBe('Two deals won today. Three follow-ups need you.');
    for (const [w, d] of [
      [0, 0],
      [0, 1],
      [2, 3],
      [14, 15],
    ]) {
      expect(text(w, d)).not.toContain('!');
    }
  });
});
