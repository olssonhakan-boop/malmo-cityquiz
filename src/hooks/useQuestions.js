import {useState} from 'react';
import {blanda} from '../utils/innehall';
import {useLocations} from './useLocations';

export const ANTAL_I_SOFFAN = 20;

/** Soffquizet: alla frågor från alla platser. */
export function tillSoffan(locations) {
  return locations.flatMap(p => p.questions.map(q => ({...q, plats: p.latitude === null ? null : p.title})));
}

/** En omgång är låst tills man spelar igen, så att den inte byts när arket hämtas. */
export function useOmgang() {
  const {locations} = useLocations();
  const ny = () => blanda(tillSoffan(locations)).slice(0, ANTAL_I_SOFFAN);
  const [fragor, setFragor] = useState(ny);
  return [fragor, () => setFragor(ny())];
}
