import React, {useEffect, useState} from 'react';
import {Modal, StatusBar} from 'react-native';
import Fraga from './Fraga';
import {t} from '../utils/i18n';
import {makeProgressId} from '../hooks/useLocations';

export const POANG = 10;
export const POANG_PA_PLATS = 30;

/** Frågorna på en plats på kartan. */
export default function QuizModal({visible, location, lang, completedIds, isOnLocation, onClose, onCompleteQuestion, soundEnabled, hapticEnabled}) {
  const [nr, setNr] = useState(0);
  const [sedda, setSedda] = useState([]); // så att en fel besvarad fråga inte kommer tillbaka direkt
  const obesvarade = location
    ? location.questions.map((q, i) => i).filter(i => !completedIds.has(makeProgressId(location.id, location.questions[i].id)))
    : [];

  useEffect(() => {
    if (visible && location) {
      setNr(obesvarade[0] ?? 0);
      setSedda([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, location?.id]);

  const fraga = location?.questions[nr];
  if (!fraga) {
    return null;
  }
  const kvar = obesvarade.filter(i => i !== nr && !sedda.includes(i));
  const nasta = kvar.find(i => i > nr) ?? kvar[0];
  const antal = location.questions.length;

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <Fraga
        key={fraga.id}
        fraga={fraga}
        plats={location.title[lang] || location.title.sv}
        raknare={antal > 1 ? t(lang, 'questionOf').replace('{n}', nr + 1).replace('{total}', antal) : null}
        bonus={isOnLocation ? t(lang, 'onLocation') : null}
        poang={isOnLocation ? POANG_PA_PLATS : POANG}
        nastaText={t(lang, nasta === undefined ? 'toMap' : 'nextQuestion')}
        lang={lang}
        onSvar={ratt => ratt && onCompleteQuestion(makeProgressId(location.id, fraga.id))}
        onNasta={() => {
          if (nasta === undefined) {
            onClose();
          } else {
            setSedda(f => [...f, nr]);
            setNr(nasta);
          }
        }}
        onStang={onClose}
        soundEnabled={soundEnabled}
        hapticEnabled={hapticEnabled}
      />
    </Modal>
  );
}
