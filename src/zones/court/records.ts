import { create } from 'zustand';
import { unlock } from '../../achievements/store';
import { readSaved, writeSaved } from '../../core/storage';
import { CASES } from './cases';

export const COURT_KEY = 'juzgado';

interface Records {
  /** Sentencias dictadas alguna vez, como `caso/sentencia`. */
  endings: readonly string[];
}

const VALID = CASES.flatMap(({ id, verdicts }) => verdicts.map((verdict) => `${id}/${verdict.id}`));

export function loadRecords(): Records {
  const { endings } = readSaved(COURT_KEY);
  return { endings: Array.isArray(endings) ? VALID.filter((id) => endings.includes(id)) : [] };
}

export const useRecords = create<Records>()(loadRecords);

export function recordEnding(caseId: string, verdictId: string) {
  const id = `${caseId}/${verdictId}`;
  const { endings } = useRecords.getState();
  const next = endings.includes(id) || !VALID.includes(id) ? endings : [...endings, id];
  if (next !== endings) {
    useRecords.setState({ endings: next });
    writeSaved(COURT_KEY, { version: 1, endings: next });
  }
  unlock('sentencia');
  const fair = (one: (typeof CASES)[number]) => one.verdicts.some(({ id: verdict, grade }) => grade === 'justa' && next.includes(`${one.id}/${verdict}`));
  if (CASES.every(fair)) unlock('justicia');
  if (next.length === VALID.length) unlock('jurisprudencia');
}

export const endingsOf = (endings: readonly string[], caseId: string) => endings.filter((id) => id.startsWith(`${caseId}/`)).length;
