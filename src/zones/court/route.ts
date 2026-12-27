import { useNavigation } from '../../core/useNavigation';

export const COURT_ID = 'juzgado';

/** `#/juzgado/tostadora` abre ese caso; sin él se ve la lista. */
export const useCasePath = () => useNavigation(({ path }) => (path[0] === COURT_ID ? path[1] : undefined));
export const openCase = (id: string) => useNavigation.getState().go([COURT_ID, id]);
export const closeCase = () => useNavigation.getState().up();
