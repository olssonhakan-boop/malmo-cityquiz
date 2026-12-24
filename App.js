import React, {useEffect, useState} from 'react';
import {BackHandler} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {SafeAreaProvider, initialWindowMetrics} from 'react-native-safe-area-context';
import HomeScreen from './src/screens/HomeScreen';
import CategoryScreen from './src/screens/CategoryScreen';
import InfoScreen from './src/screens/InfoScreen';
import MapScreen from './src/screens/MapScreen';
import SofaScreen from './src/screens/SofaScreen';
import {LANGUAGES} from './src/utils/i18n';

const LJUD = 'malmo_sound_enabled';
const VIBRATION = 'malmo_haptic_enabled';
const SPRAK = 'malmo_sprak';
const HJALP = 'malmo_hjalp_visad';

export default function App() {
  const [skarm, setSkarm] = useState('hem');
  const [kategorier, setKategorier] = useState([]);
  const [lang, setLang] = useState('sv');
  const [ljud, setLjud] = useState(true);
  const [vibration, setVibration] = useState(true);
  const [hjalpVisad, setHjalpVisad] = useState(false);

  useEffect(() => {
    AsyncStorage.multiGet([LJUD, VIBRATION, SPRAK, HJALP])
      .then(par => {
        const [l, v, s, h] = par.map(p => p[1]);
        setLjud(l !== 'false');
        setVibration(v !== 'false');
        setHjalpVisad(h === 'true');
        if (LANGUAGES.some(x => x.code === s)) {
          setLang(s);
        }
      })
      .catch(() => {});
  }, []);

  // Telefonens bakåtknapp går ett steg tillbaka i stället för att stänga appen
  useEffect(() => {
    const bakat = {kategori: 'hem', hjalp: hjalpVisad ? 'karta' : 'kategori', karta: 'hem', soffa: 'hem'};
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!bakat[skarm]) {
        return false;
      }
      setSkarm(bakat[skarm]);
      return true;
    });
    return () => sub.remove();
  }, [skarm, hjalpVisad]);

  function spara(nyckel, satt, varde) {
    satt(varde);
    AsyncStorage.setItem(nyckel, String(varde));
  }

  const val = {lang, soundEnabled: ljud, hapticEnabled: vibration};
  const hem = () => setSkarm('hem');
  const visa = () => {
    if (skarm === 'kategori') {
      return (
        <CategoryScreen
          {...val}
          onStart={k => {
            setKategorier(k);
            setSkarm(hjalpVisad ? 'karta' : 'hjalp');
          }}
        />
      );
    }
    if (skarm === 'hjalp') {
      return (
        <InfoScreen
          lang={lang}
          onStart={() => {
            spara(HJALP, setHjalpVisad, true);
            setSkarm('karta');
          }}
        />
      );
    }
    if (skarm === 'karta') {
      return <MapScreen {...val} selectedCategories={kategorier} onGoHome={hem} onGoInfo={() => setSkarm('hjalp')} />;
    }
    if (skarm === 'soffa') {
      return <SofaScreen {...val} onGoHome={hem} />;
    }
    return (
      <HomeScreen
        {...val}
        onLangChange={s => spara(SPRAK, setLang, s)}
        onToggleSound={() => spara(LJUD, setLjud, !ljud)}
        onToggleHaptic={() => spara(VIBRATION, setVibration, !vibration)}
        onStad={() => setSkarm('kategori')}
        onSoffa={() => setSkarm('soffa')}
      />
    );
  };

  return <SafeAreaProvider initialMetrics={initialWindowMetrics}>{visa()}</SafeAreaProvider>;
}
