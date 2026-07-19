import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Change this URL to your GitHub raw questions.json URL after uploading
// Example: 'https://raw.githubusercontent.com/olssonhakan-boop/malmo-cityquiz/main/questions.json'
const QUESTIONS_URL = 'https://raw.githubusercontent.com/olssonhakan-boop/malmo-cityquiz/main/questions.json';
const CACHE_KEY = 'malmo_questions_cache';
const CACHE_TTL = 1000 * 60 * 60; // 1 hour

// Fallback: local questions used if network is unavailable and no cache exists
const LOCAL_QUESTIONS = require('../../questions.json');

export function useQuestions() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchAndCache() {
      const res = await fetch(QUESTIONS_URL);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      setQuestions(data);
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ data, timestamp: Date.now() }));
    }

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const cached = await AsyncStorage.getItem(CACHE_KEY);
        if (cached) {
          const { data, timestamp } = JSON.parse(cached);
          if (Date.now() - timestamp < CACHE_TTL) {
            setQuestions(data);
            setLoading(false);
            fetchAndCache().catch(() => {});
            return;
          }
        }
        await fetchAndCache();
      } catch (err) {
        const fallback = await AsyncStorage.getItem(CACHE_KEY).catch(() => null);
        if (fallback) {
          setQuestions(JSON.parse(fallback).data);
        } else {
          setQuestions(LOCAL_QUESTIONS);
        }
        setError('offline');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const reload = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(QUESTIONS_URL);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      setQuestions(data);
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ data, timestamp: Date.now() }));
    } catch (err) {
      setError('offline');
      setQuestions(LOCAL_QUESTIONS);
    }
    setLoading(false);
  };

  return { questions, loading, error, reload };
}
