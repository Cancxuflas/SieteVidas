import { create } from 'zustand';
import { TRAVELER_FLOORS } from '../../achievements/list';
import { unlock } from '../../achievements/store';
import { readSaved, writeSaved } from '../../core/storage';
import { floorAt, LAST_FLOOR, QUIRK_IDS, type QuirkId } from './floors';

export const NOTEBOOK_KEY = 'ascensor';
/** El cuaderno guarda las últimas; las rarezas y la cuenta no se pierden. */
const PAGES = 40;

interface Notebook {
  /** De la más reciente a la más antigua, sin repetir. */
  floors: readonly number[];
  quirks: readonly QuirkId[];
  /** Plantas nuevas pisadas en total. */
  count: number;
}

export function loadNotebook(): Notebook {
  const saved = readSaved(NOTEBOOK_KEY);
  const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
  const floors = [...new Set(list(saved.floors))]
    .filter((n): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= LAST_FLOOR)
    .slice(0, PAGES);
  const quirks = list(saved.quirks);
  const count = Number.isInteger(saved.count) ? (saved.count as number) : 0;
  return { floors, quirks: QUIRK_IDS.filter((id) => quirks.includes(id)), count: Math.max(count, floors.length) };
}

export const useNotebook = create<Notebook>()(loadNotebook);

export function writeDown(number: number) {
  const { floors, quirks, count } = useNotebook.getState();
  const { quirk } = floorAt(number);
  const next: Notebook = {
    floors: [number, ...floors.filter((n) => n !== number)].slice(0, PAGES),
    quirks: quirk && !quirks.includes(quirk) ? [...quirks, quirk] : quirks,
    count: floors.includes(number) ? count : count + 1,
  };
  useNotebook.setState(next);
  writeSaved(NOTEBOOK_KEY, { version: 1, ...next });
  if (next.count >= TRAVELER_FLOORS) unlock('viajero');
  if (next.quirks.length === QUIRK_IDS.length) unlock('rarezas');
  if (number === 404) unlock('perdido');
}
