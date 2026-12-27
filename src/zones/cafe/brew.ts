import { baseOf, type BaseId, type Customer, type EffectId, type ExtraId, extraOf, type Grade, ROOM } from './menu';

export type Phase = 'order' | 'brew' | 'art' | 'served';

/** Un pedido en marcha. Las funciones de abajo devuelven el siguiente estado; ninguna lo cambia. */
export interface Order {
  readonly customer: Customer;
  readonly phase: Phase;
  /** Frase del pedido por la que va. */
  readonly at: number;
  readonly base: BaseId | null;
  readonly extras: readonly ExtraId[];
}

export const openOrder = (customer: Customer): Order => ({ customer, phase: 'order', at: 0, base: null, extras: [] });

export function listen(order: Order): Order {
  if (order.phase !== 'order') return order;
  return order.at < order.customer.order.length - 1 ? { ...order, at: order.at + 1 } : { ...order, phase: 'brew' };
}

/** Cambiar de base vacía la taza: no se puede sacar el café de debajo. */
export const pourBase = (order: Order, base: BaseId): Order => (order.phase === 'brew' && order.base !== base ? { ...order, base, extras: [] } : order);

export const canAdd = ({ phase, base, extras }: Order, id: ExtraId) => phase === 'brew' && base !== null && extras.length < ROOM && !extras.includes(id);
export const addExtra = (order: Order, id: ExtraId): Order => (canAdd(order, id) ? { ...order, extras: [...order.extras, id] } : order);
export const empty = (order: Order): Order => (order.phase === 'brew' ? { ...order, base: null, extras: [] } : order);

export const canServe = ({ phase, extras }: Order) => (phase === 'brew' || phase === 'art') && extras.length > 0;
export const decorate = (order: Order): Order => (order.phase === 'brew' && canServe(order) ? { ...order, phase: 'art' } : order);
export const serve = (order: Order): Order => (canServe(order) ? { ...order, phase: 'served' } : order);
/** Otra taza para el mismo cliente. */
export const again = (order: Order): Order => ({ ...order, phase: 'brew', base: null, extras: [] });

export function gradeOf({ customer, base, extras }: Order): Grade {
  if (extras.includes(customer.hates)) return 'fatal';
  const right = customer.wants.filter((id) => extras.includes(id)).length;
  if (right === 2 && base === customer.base) return 'perfecta';
  return right > 0 ? 'rica' : 'rara';
}

/** Lo que se nota al beberlo: lo que se deseaba, lo que no se soporta o, si no, lo último que se echó. */
export function effectsOf(order: Order): readonly EffectId[] {
  const { customer, extras } = order;
  const grade = gradeOf(order);
  const strong = grade === 'fatal' ? [customer.hates] : grade === 'perfecta' ? customer.wants : extras.slice(-1);
  return strong.map((id) => extraOf(id).effect);
}

/** Pista para la siguiente taza, sin decir qué falta. */
export function hintOf(order: Order): string {
  const { customer, base, extras } = order;
  const grade = gradeOf(order);
  if (grade === 'perfecta') return 'Era justo lo que quería.';
  if (grade === 'fatal') return `No soporta esto: ${extraOf(customer.hates).name.toLowerCase()}.`;
  const right = customer.wants.filter((id) => extras.includes(id));
  const drink = base === customer.base ? 'La bebida es la suya' : 'Prefería otra bebida';
  if (right.length === 2) return 'Los ingredientes son esos, pero prefería otra bebida.';
  return right.length ? `${drink} y ha notado esto: ${extraOf(right[0]!).name.toLowerCase()}. Falta algo.` : `${drink}, pero los ingredientes no van por ahí.`;
}

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
export function nameOf({ base, extras }: Order): string {
  if (!base) return 'Taza vacía';
  const names = extras.map((id) => lower(extraOf(id).name));
  const last = names.pop();
  if (!last) return baseOf(base).name;
  return `${baseOf(base).name} con ${names.length ? `${names.join(', ')} y ${last}` : last}`;
}
