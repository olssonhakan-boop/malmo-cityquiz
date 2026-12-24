import React, {useMemo, useState} from 'react';
import {ImageBackground, ScrollView, StatusBar, Text, TouchableOpacity, View} from 'react-native';
import {Ikon, Knapp} from '../components/Delar';
import {useLocations} from '../hooks/useLocations';
import {FARG, KATEGORIER, KATEGORIORDNING, useMatt} from '../tema';
import {categoryLabel, t} from '../utils/i18n';
import {playClick} from '../utils/sound';

/** Allt är valt från början. Man trycker bort det man inte vill ha. */
export default function CategoryScreen({lang, onStart, soundEnabled, hapticEnabled}) {
  const {s, topp, botten} = useMatt();
  const {locations} = useLocations();
  const [bortvalda, setBortvalda] = useState([]);
  const finns = useMemo(
    () => KATEGORIORDNING.filter(k => locations.some(p => p.questions.some(q => q.category === k))),
    [locations],
  );
  const valda = finns.filter(k => !bortvalda.includes(k));

  function vaxla(k) {
    playClick(soundEnabled, hapticEnabled);
    setBortvalda(b => (b.includes(k) ? b.filter(x => x !== k) : [...b, k]));
  }

  return (
    <View style={{flex: 1, backgroundColor: FARG.bakgrund, paddingTop: topp + s(16), paddingBottom: botten + s(12), paddingHorizontal: s(20)}}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <Text style={{fontSize: s(28), fontWeight: '800', color: '#fff', textAlign: 'center', marginBottom: s(16)}}>
        {t(lang, 'categoryTitle')}
      </Text>
      <ScrollView style={{flex: 1}} contentContainerStyle={{gap: s(12), paddingBottom: s(12)}} showsVerticalScrollIndicator={false}>
        {finns.map(k => {
          const vald = valda.includes(k);
          return (
            <TouchableOpacity
              key={k}
              activeOpacity={0.85}
              onPress={() => vaxla(k)}
              accessibilityRole="checkbox"
              accessibilityState={{checked: vald}}
              style={{height: s(142), borderRadius: s(20), overflow: 'hidden', borderWidth: s(4), borderColor: vald ? FARG.guld : 'rgba(255,255,255,0.3)'}}>
              <ImageBackground source={KATEGORIER[k].kort} style={{flex: 1, justifyContent: 'space-between', padding: s(10), opacity: vald ? 1 : 0.5}}>
                <View
                  style={{
                    width: s(36),
                    height: s(36),
                    borderRadius: s(18),
                    borderWidth: 2,
                    borderColor: vald ? FARG.text : '#fff',
                    backgroundColor: vald ? FARG.guld : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  {vald ? <Ikon kod={0xe5ca} storlek={s(28)} farg={FARG.text} /> : null}
                </View>
                <Text style={{fontSize: s(22), lineHeight: s(26), fontWeight: '800', color: '#fff', width: s(128)}}>{categoryLabel(lang, k)}</Text>
              </ImageBackground>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      <Knapp
        text={t(lang, 'selectStartBtn')}
        disabled={valda.length === 0}
        onPress={() => {
          playClick(soundEnabled, hapticEnabled);
          onStart(valda);
        }}
      />
    </View>
  );
}
