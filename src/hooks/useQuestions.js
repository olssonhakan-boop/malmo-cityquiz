import {useState} from 'react';
import {useLocations} from './useLocations';

const SPRAK = ['sv', 'en', 'de'];
const perSprak = f => Object.fromEntries(SPRAK.map(l => [l, f(l)]));

/** Soffquizet: alla frågor från alla platser. */
export function tillSoffan(locations) {
  return locations.flatMap(p =>
    p.questions.map(q => ({
      id: q.id,
      category: q.category,
      title: p.latitude === null ? null : p.title,
      question: q.prompt,
      options: perSprak(l => q.options.map(o => o.label[l])),
      correctAnswer: q.options.find(o => o.id === q.correctOptionId).label,
      funFact: q.fact,
    })),
  );
}

export function useQuestions() {
  const {locations} = useLocations();
  // Listan låses när quizet öppnas, så att den inte byts mitt i en omgång
  const [questions] = useState(() => tillSoffan(locations));
  return {questions, loading: false};
}
