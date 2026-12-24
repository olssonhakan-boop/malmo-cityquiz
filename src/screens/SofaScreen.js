import React, {useState} from 'react';
import {StatusBar, View} from 'react-native';
import Fraga from '../components/Fraga';
import Resultat, {raknaPerKategori} from '../components/Resultat';
import {useOmgang} from '../hooks/useQuestions';
import {t} from '../utils/i18n';
import {playClick, playSuccess} from '../utils/sound';

export default function SofaScreen({lang, onGoHome, soundEnabled, hapticEnabled}) {
  const [fragor, nyOmgang] = useOmgang();
  const [nr, setNr] = useState(0);
  const [ratta, setRatta] = useState([]);
  const fraga = fragor[nr];
  const antal = fragor.length;

  function nasta() {
    if (nr + 1 >= antal) {
      playSuccess(soundEnabled, hapticEnabled);
    }
    setNr(nr + 1);
  }

  function igen() {
    playClick(soundEnabled, hapticEnabled);
    nyOmgang();
    setRatta([]);
    setNr(0);
  }

  return (
    <View style={{flex: 1}}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      {fraga ? (
        <Fraga
          key={`${fraga.id}-${nr}`}
          fraga={fraga}
          plats={fraga.plats ? fraga.plats[lang] || fraga.plats.sv : null}
          raknare={t(lang, 'questionOf').replace('{n}', nr + 1).replace('{total}', antal)}
          nastaText={t(lang, nr + 1 >= antal ? 'seeResult' : 'nextQuestion')}
          lang={lang}
          onSvar={ratt => ratt && setRatta(r => [...r, fraga.id])}
          onNasta={nasta}
          onStang={onGoHome}
          soundEnabled={soundEnabled}
          hapticEnabled={hapticEnabled}
        />
      ) : (
        <Resultat
          rubrik={t(lang, ratta.length === antal ? 'allRight' : ratta.length >= antal * 0.4 ? 'wellDone' : 'goodTry')}
          tal={ratta.length}
          under={t(lang, 'rightOf').replace('{total}', antal)}
          perKategori={raknaPerKategori(fragor, f => ratta.includes(f.id))}
          lang={lang}
          onIgen={igen}
          onHem={onGoHome}
        />
      )}
    </View>
  );
}
