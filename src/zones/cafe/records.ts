import { create } from 'zustand';
import { unlock } from '../../achievements/store';
import { readSaved, writeSaved } from '../../core/storage';
import { effectsOf, gradeOf, type Order } from './brew';
import { CUSTOMERS, EFFECT_IDS, type EffectId } from './menu';

export const CAFE_KEY = 'cafeteria';

interface Records {
  /** Clientes a los que se ha servido alguna vez justo lo que querían. */
  happy: readonly string[];
  /** Los que se han llevado justo lo que no soportan. */
  upset: readonly string[];
  /** Efectos que se han visto. */
  effects: readonly EffectId[];
}

const ids = (saved: unknown) => (Array.isArray(saved) ? CUSTOMERS.map(({ id }) => id).filter((id) => saved.includes(id)) : []);

export function loadRecords(): Records {
  const { happy, upset, effects } = readSaved(CAFE_KEY);
  return {
    happy: ids(happy),
    upset: ids(upset),
    effects: Array.isArray(effects) ? EFFECT_IDS.filter((id) => effects.includes(id)) : [],
  };
}
export const useRecords = create<Records>()(loadRecords);

export function recordDrink(order: Order) {
  const { happy, upset, effects } = useRecords.getState();
  const grade = gradeOf(order);
  const { id } = order.customer;
  const next: Records = {
    happy: grade === 'perfecta' ? [...new Set([...happy, id])] : happy,
    upset: grade === 'fatal' ? [...new Set([...upset, id])] : upset,
    effects: [...new Set([...effects, ...effectsOf(order)])],
  };
  useRecords.setState(next);
  writeSaved(CAFE_KEY, { version: 1, ...next });
  unlock('barista');
  if (next.happy.length === CUSTOMERS.length) unlock('parroquia');
  if (next.upset.length === CUSTOMERS.length) unlock('desastre');
}
