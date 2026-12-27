import { swapZone } from '../../core/travel';
import { useNavigation } from '../../core/useNavigation';
import { parseFloor } from './floors';

export const ELEVATOR_ID = 'ascensor';

/** `#/ascensor/8412` es la planta 8412: el enlace lleva a cualquiera al mismo mundo. */
export const useFloorPath = () => useNavigation(({ path }) => (path[0] === ELEVATOR_ID ? parseFloor(path[1]) : null));

/** No añade pasos al historial: con Atrás se vuelve al mapa, no a todas las plantas. */
export const goToFloor = (number: number) => useNavigation.getState().replace([ELEVATOR_ID, String(number)]);
export const leaveElevator = () => swapZone();
