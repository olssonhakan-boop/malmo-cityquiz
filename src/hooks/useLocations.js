import {useState, useEffect, useCallback} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {byggPlatser, arDugligt, lasCsv} from '../utils/innehall';

// Frågorna redigeras i det här kalkylarket. Det måste vara delat med
// "Alla med länken: läsbehörighet" för att appen ska kunna hämta det.
const ARK = 'https://docs.google.com/spreadsheets/d/1x0kTxmcFyTJ8JOa_cXR5CSfN743PDaQC3hG6-QRqzOg/export?format=csv&gid=';
const FLIKAR = {fragor: 370156312, platser: 884176871, engelska: 500859167, tyska: 2078823007};
const CACHE_KEY = 'malmo_ark_v2';

// Följer med i appen och används utan internet
const MEDFOLJANDE = byggPlatser(require('../../data/fragor.json'));

let senaste = MEDFOLJANDE;
let pagaende = null;
const lyssnare = new Set();

function visa(platser) {
  senaste = platser;
  lyssnare.forEach(f => f(platser));
}

async function hamtaFlik(gid) {
  const res = await fetch(ARK + gid);
  const typ = res.headers?.get?.('content-type') || '';
  if (!res.ok || !typ.includes('csv')) {
    throw new Error('Arket går inte att läsa');
  }
  return lasCsv(await res.text());
}

export function hamtaArk() {
  if (!pagaende) {
    pagaende = (async () => {
      try {
        const sparat = await AsyncStorage.getItem(CACHE_KEY);
        if (sparat) {
          const platser = byggPlatser(JSON.parse(sparat));
          if (arDugligt(platser)) {
            visa(platser);
          }
        }
      } catch (_) {}
      try {
        const namn = Object.keys(FLIKAR);
        const delar = await Promise.all(namn.map(n => hamtaFlik(FLIKAR[n])));
        const ark = Object.fromEntries(namn.map((n, i) => [n, delar[i]]));
        const platser = byggPlatser(ark);
        if (arDugligt(platser)) {
          visa(platser);
          await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(ark));
          console.log('CITYQUIZ ark hämtat', platser.length);
        }
      } catch (e) {
        console.log('CITYQUIZ ark inte hämtat:', e.message);
        pagaende = null; // försök igen nästa gång en skärm öppnas
      }
    })();
  }
  return pagaende;
}

export function useLocations() {
  const [locations, setLocations] = useState(senaste);

  useEffect(() => {
    lyssnare.add(setLocations);
    setLocations(senaste);
    hamtaArk();
    return () => {
      lyssnare.delete(setLocations);
    };
  }, []);

  const reload = useCallback(() => hamtaArk(), []);
  return {locations, loading: false, error: null, reload};
}

export function makeProgressId(locationId, questionId) {
  return `${locationId}:${questionId}`;
}

export function isLocationComplete(location, completedIds) {
  return location.questions.every(q =>
    completedIds.has(makeProgressId(location.id, q.id)),
  );
}

export function locationProgress(location, completedIds) {
  const done = location.questions.filter(q =>
    completedIds.has(makeProgressId(location.id, q.id)),
  ).length;
  return {done, total: location.questions.length};
}
