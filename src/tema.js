// Utseendet på ett ställe: färger, mått och de fyra kategorierna.
import {useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

export const FARG = {
  bakgrund: '#22374A',
  guld: '#E8C45C',
  ljusguld: '#FFDF85',
  papper: '#F6EEE2',
  text: '#1A2632',
  ratt: '#1F7A43',
  fel: '#B3372F',
};

// Bilderna till varje kategori: kort = kategorivalet, fraga = bakom frågan, vav = bakom svaret
export const KATEGORIER = {
  historia: {
    farg: '#355C40',
    ikon: String.fromCodePoint(0xea3e),
    kort: require('./assets/kort_historia.jpg'),
    fraga: require('./assets/fraga_historia.jpg'),
    vav: require('./assets/vav_historia.jpg'),
  },
  arkitektur: {
    farg: '#36526B',
    ikon: String.fromCodePoint(0xf200),
    kort: require('./assets/kort_arkitektur.jpg'),
    fraga: require('./assets/fraga_arkitektur.jpg'),
    vav: require('./assets/vav_arkitektur.jpg'),
  },
  kultur: {
    farg: '#4E4A7F',
    ikon: String.fromCodePoint(0xea66),
    kort: require('./assets/kort_kultur.jpg'),
    fraga: require('./assets/fraga_kultur.jpg'),
    vav: require('./assets/vav_kultur.jpg'),
  },
  kuriosa: {
    farg: '#7E3A3E',
    ikon: String.fromCodePoint(0xf04c),
    kort: require('./assets/kort_kuriosa.jpg'),
    fraga: require('./assets/fraga_kuriosa.jpg'),
    vav: require('./assets/vav_kuriosa.jpg'),
  },
};
export const KATEGORIORDNING = Object.keys(KATEGORIER);

/** Mått som följer skärmens bredd. s(390) är hela bredden. */
export function useMatt() {
  const {width, height} = useWindowDimensions();
  const kanter = useSafeAreaInsets();
  const skala = Math.min(width, 560) / 390;
  return {
    bredd: width,
    hojd: height,
    s: n => Math.round(n * skala),
    topp: Math.max(kanter.top, 24),
    botten: Math.max(kanter.bottom, 10),
  };
}
