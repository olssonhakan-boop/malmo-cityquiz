import React, {useState, useMemo} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ImageBackground,
  StatusBar,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import {t, categoryLabel} from '../utils/i18n';
import {playClick} from '../utils/sound';
import {useLocations} from '../hooks/useLocations';
import {useCategories} from '../hooks/useCategories';

const BG_IMAGE = require('../assets/category.jpg');

const CATEGORY_IMAGES = {
  historia: require('../assets/historia.jpg'),
  personer: require('../assets/kandisar.jpg'),
  arkitektur: require('../assets/platser.jpg'),
};
const DEFAULT_IMAGE = require('../assets/category.jpg');

const GOLD = '#C8A840';
const CARD_BG = 'rgba(44,30,15,0.78)';

export default function CategoryScreen({lang, onStart, soundEnabled, hapticEnabled}) {
  const {width, height} = useWindowDimensions();
  const s = makeStyles(width, height);
  const {locations, loading, error} = useLocations();
  const {getCategoryConfig} = useCategories();

  const [selected, setSelected] = useState([]);

  const categories = useMemo(() => {
    const set = new Set(locations.filter(loc => loc.category).map(loc => loc.category));
    return Array.from(set).sort((a, b) => categoryLabel(lang, a).localeCompare(categoryLabel(lang, b)));
  }, [locations, lang]);

  function toggle(id) {
    setSelected(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id],
    );
  }

  function handleStart() {
    onStart({mode: 'map', categories: selected.length > 0 ? selected : categories});
  }

  if (loading && categories.length === 0) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={GOLD} />
        <Text style={s.loadingText}>{t(lang, 'loading')}</Text>
      </View>
    );
  }

  if (error && categories.length === 0) {
    return (
      <View style={s.center}>
        <Text style={s.errorText}>{t(lang, 'errorFetch')}</Text>
      </View>
    );
  }

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <ImageBackground source={BG_IMAGE} style={s.bg} resizeMode="cover">
        <View style={s.overlay} />
        <SafeAreaView style={s.safe}>

          <Text style={s.title}>{t(lang, 'categoryTitle')}</Text>
          <Text style={s.hint}>{t(lang, 'categoryHint')}</Text>

          <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={s.grid}>
              {categories.map(cat => {
                const isSel = selected.includes(cat);
                const cfg = getCategoryConfig(cat);
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[s.card, isSel && s.cardSelected]}
                    onPress={() => { playClick(soundEnabled, hapticEnabled); toggle(cat); }}
                    activeOpacity={0.85}>
                    <ImageBackground
                      source={CATEGORY_IMAGES[cat] ?? DEFAULT_IMAGE}
                      style={s.cardBg}
                      resizeMode="cover"
                      imageStyle={s.cardImage}>
                      <View style={s.cardDimOverlay} />
                      <View style={s.cardContent}>
                        <View style={s.labelBadge}>
                          <Text style={s.cardIcon}>{cfg.icon}</Text>
                          <Text style={s.cardLabel}>{categoryLabel(lang, cat)}</Text>
                        </View>
                      </View>
                      <View style={[s.checkBadge, isSel && s.checkBadgeSel]}>
                        {isSel && <Text style={s.checkIcon}>✓</Text>}
                      </View>
                    </ImageBackground>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <View style={s.btnRow}>
            <TouchableOpacity style={s.goldBtn} onPress={() => { playClick(soundEnabled, hapticEnabled); handleStart(); }} activeOpacity={0.85}>
              <View style={s.goldBtnHighlight} />
              <Text style={s.goldBtnText}>{t(lang, 'selectStartBtn')}</Text>
            </TouchableOpacity>
          </View>

        </SafeAreaView>
      </ImageBackground>
    </View>
  );
}

function makeStyles(width, height) {
  const wp = pct => width * (pct / 100);
  const hp = pct => height * (pct / 100);
  const fs = size => Math.round(size * (width / 390));

  const CARD_H = hp(15);

  return StyleSheet.create({
    root: {flex: 1},
    bg: {flex: 1},
    overlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(8,4,0,0.50)',
    },
    safe: {flex: 1, paddingHorizontal: wp(5)},
    center: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(8,4,0,0.85)',
    },
    loadingText: {marginTop: hp(1.5), fontSize: fs(15), color: '#fff'},
    errorText: {fontSize: fs(15), color: '#e74c3c', textAlign: 'center'},

    title: {
      fontSize: fs(22),
      fontWeight: '800',
      color: '#fff',
      textAlign: 'center',
      marginTop: hp(6),
      marginBottom: hp(0.5),
    },
    hint: {
      fontSize: fs(13),
      color: 'rgba(255,255,255,0.6)',
      textAlign: 'center',
      marginBottom: hp(2.5),
    },

    scroll: {flex: 1},
    scrollContent: {paddingBottom: hp(2)},

    grid: {gap: hp(2)},

    card: {
      height: CARD_H,
      borderRadius: wp(3),
      overflow: 'hidden',
      borderWidth: 2,
      borderColor: 'transparent',
      elevation: 6,
    },
    cardSelected: {borderColor: GOLD},
    cardBg: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    cardImage: {borderRadius: wp(3)},
    cardDimOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.25)',
    },
    cardContent: {padding: wp(3)},
    labelBadge: {
      backgroundColor: CARD_BG,
      alignSelf: 'flex-start',
      borderRadius: wp(2),
      paddingVertical: hp(0.5),
      paddingHorizontal: wp(3),
      flexDirection: 'row',
      alignItems: 'center',
      gap: wp(1.5),
    },
    cardIcon: {
      fontFamily: 'MaterialSymbolsOutlined',
      fontSize: fs(16),
      color: GOLD,
    },
    cardLabel: {
      fontSize: fs(15),
      fontWeight: '800',
      color: '#fff',
    },
    checkBadge: {
      position: 'absolute',
      top: wp(2.5),
      right: wp(2.5),
      width: wp(7),
      height: wp(7),
      borderRadius: wp(3.5),
      backgroundColor: 'transparent',
      borderWidth: 2,
      borderColor: 'rgba(255,255,255,0.8)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkBadgeSel: {
      backgroundColor: GOLD,
      borderColor: GOLD,
    },
    checkIcon: {
      fontSize: fs(14),
      fontWeight: '900',
      color: '#1a0f00',
    },

    btnRow: {
      alignItems: 'center',
      marginTop: hp(2.5),
      marginBottom: hp(2),
    },
    goldBtn: {
      backgroundColor: GOLD,
      borderRadius: 50,
      paddingVertical: hp(1.6),
      paddingHorizontal: wp(10),
      overflow: 'hidden',
      elevation: 8,
      borderBottomWidth: 4,
      borderBottomColor: 'rgba(0,0,0,0.30)',
    },
    goldBtnHighlight: {
      position: 'absolute',
      top: 0, left: 0, right: 0,
      height: '45%',
      backgroundColor: 'rgba(255,255,255,0.25)',
      borderRadius: 50,
    },
    goldBtnText: {
      color: '#1a0f00',
      fontSize: fs(15),
      fontWeight: '700',
      letterSpacing: 0.3,
    },
  });
}
