import { useNavigation } from '../../core/useNavigation';

export const CAFE_ID = 'cafeteria';
export const CV_ID = 'curriculum';

/** `#/cafeteria/luna` atiende a la luna y `#/cafeteria/curriculum` abre el currículum. */
export const useGuestPath = () => useNavigation(({ path }) => (path[0] === CAFE_ID ? path[1] : undefined));
export const openGuest = (id: string) => useNavigation.getState().go([CAFE_ID, id]);
export const openCv = () => useNavigation.getState().replace([CAFE_ID, CV_ID]);
export const goBack = () => useNavigation.getState().up();
