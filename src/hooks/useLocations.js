import {useState, useEffect} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LOCATIONS_URL =
  'https://raw.githubusercontent.com/olssonhakan-boop/malmo-cityquiz/main/data/quizLocations.json';
const CACHE_KEY = 'malmo_locations_cache';
const CACHE_TTL = 1000 * 60 * 60; // 1 timme

const LOCAL_LOCATIONS = require('../../data/quizLocations.json');

export function useLocations() {
  const [locations, setLocations] = useState(LOCAL_LOCATIONS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchAndCache() {
      const res = await fetch(LOCATIONS_URL);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      setLocations(data);
      await AsyncStorage.setItem(
        CACHE_KEY,
        JSON.stringify({data, timestamp: Date.now()}),
      );
    }

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const cached = await AsyncStorage.getItem(CACHE_KEY);
        if (cached) {
          const {data, timestamp} = JSON.parse(cached);
          if (Date.now() - timestamp < CACHE_TTL) {
            setLocations(data);
            setLoading(false);
            return;
          }
        }
        await fetchAndCache();
      } catch (_) {
        setLocations(LOCAL_LOCATIONS);
      }
      setLoading(false);
    }

    load();
  }, []);

  const reload = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(LOCATIONS_URL);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      setLocations(data);
      await AsyncStorage.setItem(
        CACHE_KEY,
        JSON.stringify({data, timestamp: Date.now()}),
      );
    } catch (e) {
      setError(e.message || 'Kunde inte hämta platser');
      setLocations(LOCAL_LOCATIONS);
    }
    setLoading(false);
  };

  return {locations, loading, error, reload};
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
