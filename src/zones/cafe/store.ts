import { create } from 'zustand';
import { playSound } from '../../engine/audio';
import { useStage } from '../../core/stage';
import type { Figure } from '../../creatures/cast/types';
import type { PatternId } from './art';
import { addExtra, again, canAdd, decorate, empty, gradeOf, listen, openOrder, type Order, pourBase, serve } from './brew';
import { clearCup, drawPattern, foam, handOver, pour, type Tool } from './cup';
import { type BaseId, CUSTOMERS, type Customer, type ExtraId, RECRUITER } from './menu';
import { openCv } from './route';
import { recordDrink } from './records';
import { isTouring } from '../../tour/store';

export interface Guest {
  id: string;
  who: Figure;
  name: string;
}
export const GUESTS: readonly (Guest & { about: string })[] = [...CUSTOMERS, RECRUITER];

interface CafeState {
  order: Order | null;
  /** Frase de quien busca programador, si es a quien se atiende. */
  meeting: number | null;
  /** Quien está sentado: el que se atiende o el señalado en la lista. */
  staged: Guest;
  /** Ya ha bebido y se le nota. */
  tasted: boolean;
  /** Se le sirvió con dibujo. */
  drawn: boolean;
  tool: Tool;
  highlighted: string | null;
}

export const useCafe = create<CafeState>()(() => ({
  order: null,
  meeting: null,
  staged: GUESTS[0]!,
  tasted: false,
  drawn: false,
  tool: 'leche',
  highlighted: null,
}));

let sip = 0;
const change = (step: (order: Order) => Order, rest: Partial<CafeState> = {}) => {
  const { order } = useCafe.getState();
  if (order) useCafe.setState({ order: step(order), ...rest });
};

export function attend(guest: Customer | typeof RECRUITER | null) {
  clearTimeout(sip);
  clearCup();
  const recruiting = guest?.id === RECRUITER.id;
  useCafe.setState({
    order: guest && !recruiting ? openOrder(guest as Customer) : null,
    meeting: recruiting ? 0 : null,
    ...(guest && { staged: guest }),
    tasted: false,
    drawn: false,
    highlighted: null,
  });
}
export const preview = (staged: Guest) => useCafe.setState({ staged });
export const highlight = (highlighted: string | null) => useCafe.setState({ highlighted });

export function next() {
  const { meeting } = useCafe.getState();
  if (meeting === null) change(listen);
  else if (meeting < RECRUITER.order.length - 1) useCafe.setState({ meeting: meeting + 1 });
  else openCv();
}

export function choose(id: BaseId) {
  const { order } = useCafe.getState();
  if (order?.phase !== 'brew' || order.base === id) return;
  playSound('drop');
  pour(id);
  change((now) => pourBase(now, id));
}
export function add(id: ExtraId) {
  const { order } = useCafe.getState();
  if (!order || !canAdd(order, id)) return;
  playSound('swing');
  pour(id);
  change((now) => addExtra(now, id));
}
export function tipOut() {
  playSound('drain');
  clearCup();
  change(empty);
}

export const startArt = () => change(decorate, { tool: 'leche' });
export const pick = (tool: Tool) => useCafe.setState({ tool });
export function draw(id: PatternId) {
  playSound('ramp');
  drawPattern(id);
}
export const wipe = () => foam.clear();

export function serveCup() {
  const drawn = foam.touched;
  change(serve, { drawn, tasted: false });
  const { order } = useCafe.getState();
  if (order?.phase !== 'served') return;
  playSound('bell');
  const wait = handOver();
  const taste = () => {
    useCafe.setState({ tasted: true });
    playSound(gradeOf(order) === 'perfecta' ? 'levelUp' : gradeOf(order) === 'fatal' ? 'lose' : 'pass');
    // En la visita guiada se sirve sola: no es mérito de nadie.
    if (!isTouring()) recordDrink(order);
  };
  clearTimeout(sip);
  if (wait === 0 || useStage.getState().status === 'failed') taste();
  else sip = window.setTimeout(taste, wait * 1000);
}
export function another() {
  clearCup();
  change(again, { tasted: false, drawn: false });
}
export function leave() {
  attend(null);
}
