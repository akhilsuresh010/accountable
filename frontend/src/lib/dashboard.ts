import { format, parseISO } from 'date-fns';

const WORDS = [
  'Zero',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
];

export function countWord(n: number): string {
  return WORDS[n] ?? String(n);
}

export interface SummarySentence {
  before: string;
  emphasis: string;
  after: string;
}

export function heroSummary(wonToday: number, dueNow: number): SummarySentence {
  if (wonToday === 0 && dueNow === 0) {
    return { before: '', emphasis: 'Nothing', after: ' due today.' };
  }
  const wonText =
    wonToday > 0 ? `${countWord(wonToday)} ${wonToday === 1 ? 'deal' : 'deals'} won today. ` : '';
  if (dueNow === 0) {
    return {
      before: '',
      emphasis: `${countWord(wonToday)} ${wonToday === 1 ? 'deal' : 'deals'}`,
      after: ' won today. Nothing due today.',
    };
  }
  const taskPhrase = `${countWord(dueNow)} ${dueNow === 1 ? 'follow-up' : 'follow-ups'}`;
  const verb = dueNow === 1 ? 'needs' : 'need';
  return {
    before: wonText,
    emphasis: taskPhrase,
    after: ` ${verb} you.`,
  };
}

export function formatMonthShort(ym: string): string {
  return format(parseISO(`${ym}-01T00:00:00`), 'MMM');
}

export function formatMonthLong(ym: string): string {
  return format(parseISO(`${ym}-01T00:00:00`), 'MMMM yyyy');
}
