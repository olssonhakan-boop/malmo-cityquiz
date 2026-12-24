import React from 'react';
import {ScrollView, StatusBar, Text, View} from 'react-native';
import {Ikon, Knapp} from '../components/Delar';
import {FARG, KATEGORIER, useMatt} from '../tema';
import {t} from '../utils/i18n';

const RADER = [
  [0xe0c8, 'infoGa', 'infoGaText'],
  [0xe8fd, 'infoSvara', 'infoSvaraText'],
  [0xe838, 'infoPoang', 'infoPoangText'],
];

/** Visas första gången, och när man trycker på frågetecknet på kartan. */
export default function InfoScreen({lang, onStart}) {
  const {s, topp, botten} = useMatt();
  return (
    <View style={{flex: 1, backgroundColor: FARG.bakgrund, paddingTop: topp + s(20), paddingBottom: botten + s(12), paddingHorizontal: s(20)}}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <ScrollView contentContainerStyle={{flexGrow: 1, justifyContent: 'center', gap: s(16), paddingBottom: s(16)}} showsVerticalScrollIndicator={false}>
        <Text style={{fontSize: s(33), fontWeight: '800', color: '#fff', textAlign: 'center', marginBottom: s(14)}}>{t(lang, 'infoTitle')}</Text>
        {RADER.map(([ikon, rubrik, text]) => (
          <View key={rubrik} style={{flexDirection: 'row', alignItems: 'center', gap: s(16), backgroundColor: FARG.papper, borderRadius: s(20), padding: s(18)}}>
            <View style={{width: s(60), height: s(60), borderRadius: s(30), backgroundColor: KATEGORIER.arkitektur.farg, alignItems: 'center', justifyContent: 'center'}}>
              <Ikon kod={ikon} storlek={s(38)} farg={FARG.guld} />
            </View>
            <View style={{flex: 1}}>
              <Text style={{fontSize: s(22), fontWeight: '800', color: FARG.text}}>{t(lang, rubrik)}</Text>
              <Text style={{fontSize: s(20), lineHeight: s(27), color: FARG.text}}>{t(lang, text)}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
      <Knapp text={t(lang, 'infoStartBtn')} onPress={onStart} />
    </View>
  );
}
