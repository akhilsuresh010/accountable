import {
  dueLabel,
  formatDate,
  money,
  overdueText,
  parseMoney,
  percent,
  shortDate,
  shortMoney,
  longDate,
  dayHeading,
} from './format';

describe('money (spec 3.2)', () => {
  it('always shows the currency', () => {
    expect(money(4_850_000)).toBe('$48,500');
    expect(money(0)).toBe('$0');
    expect(money(1_250_050)).toBe('$12,500.50');
    expect(money(95_000_000)).toBe('$950,000');
  });
  it('short forms for chart axes and funnel labels', () => {
    expect(shortMoney(160_000_000)).toBe('$1.6M');
    expect(shortMoney(210_000_000)).toBe('$2.1M');
    expect(shortMoney(90_500_000)).toBe('$905K');
    expect(shortMoney(2_500_000)).toBe('$25K');
    expect(shortMoney(100_000_000)).toBe('$1M');
    expect(shortMoney(95_000)).toBe('$950');
    expect(shortMoney(0)).toBe('$0');
  });
  it('parses what people type into a value field', () => {
    expect(parseMoney('48,500')).toBe(4_850_000);
    expect(parseMoney('$48500.5')).toBe(4_850_050);
    expect(parseMoney(' 12 ')).toBe(1200);
    expect(parseMoney('')).toBeNull();
    expect(parseMoney('abc')).toBeNaN();
  });
  it('percent', () => {
    expect(percent(75)).toBe('75%');
  });
});

describe('dates (spec 3.2, R-ACT-2)', () => {
  const today = '2026-12-01';
  it('formats dates for tables and cards', () => {
    expect(formatDate('2026-03-12')).toBe('12 Mar 2026');
    expect(formatDate('2026-03-12T10:30:00')).toBe('12 Mar 2026');
    expect(formatDate(null)).toBe('');
    expect(shortDate('2026-12-04')).toBe('4 Dec');
    expect(longDate('2026-12-01')).toBe('Tuesday, 1 December 2026');
  });
  it('says Today, Yesterday and how overdue', () => {
    expect(dayHeading('2026-12-01T09:00:00', today)).toBe('Today');
    expect(dayHeading('2026-11-30T09:00:00', today)).toBe('Yesterday');
    expect(dayHeading('2026-11-20T09:00:00', today)).toBe('20 Nov 2026');
    expect(overdueText('2026-11-28', today)).toBe('3 days overdue');
    expect(overdueText('2026-11-30', today)).toBe('1 day overdue');
  });
  it('labels a follow-up by its state', () => {
    expect(dueLabel('2026-11-28', today)).toBe('3 days overdue');
    expect(dueLabel('2026-12-01', today)).toBe('Today');
    expect(dueLabel('2026-12-04', today)).toBe('4 Dec');
  });
});
