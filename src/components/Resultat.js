import React from 'react';
import {ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {Knapp} from './Delar';
import {FARG, KATEGORIER, KATEGORIORDNING, useMatt} from '../tema';
import {categoryLabel, t} from '../utils/i18n';

/** Sista sidan i båda quizen. perKategori = {historia: {ratt, antal}, ...} */
export default function Resultat({rubrik, tal, under, perKategori, lang, onIgen, onHem}) {
  const {s, topp, botten} = useMatt();
  return (
    <View style={{flex: 1, backgroundColor: FARG.bakgrund, paddingTop: topp + s(14), paddingBottom: botten + s(4), paddingHorizontal: s(20)}}>
      <ScrollView contentContainerStyle={{flexGrow: 1, justifyContent: 'center', paddingBottom: s(14)}} showsVerticalScrollIndicator={false}>
        <Text style={{fontSize: s(33), fontWeight: '800', color: '#fff', textAlign: 'center'}}>{rubrik}</Text>
        <Text style={{fontSize: s(88), lineHeight: s(102), fontWeight: '800', color: FARG.ljusguld, textAlign: 'center'}}>{tal}</Text>
        <Text style={{fontSize: s(23), fontWeight: '600', color: '#fff', textAlign: 'center', marginBottom: s(22)}}>{under}</Text>
        <View style={{backgroundColor: FARG.papper, borderRadius: s(20), paddingHorizontal: s(18), paddingVertical: s(8)}}>
          {KATEGORIORDNING.filter(k => perKategori[k]?.antal).map(k => {
            const {ratt, antal} = perKategori[k];
            return (
              <View key={k} style={{paddingVertical: s(10)}}>
                <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
                  <Text style={{fontSize: s(20), fontWeight: '700', color: FARG.text}}>{categoryLabel(lang, k)}</Text>
                  <Text style={{fontSize: s(20), fontWeight: '700', color: FARG.text}}>{`${ratt} ${t(lang, 'of')} ${antal}`}</Text>
                </View>
                <View style={{height: s(13), borderRadius: s(7), backgroundColor: '#D9CDBB', marginTop: s(6), overflow: 'hidden'}}>
                  <View style={{height: '100%', width: `${(ratt / antal) * 100}%`, borderRadius: s(7), backgroundColor: KATEGORIER[k].farg}} />
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
      <Knapp text={t(lang, 'playAgain')} onPress={onIgen} />
      <TouchableOpacity onPress={onHem} style={{paddingVertical: s(16)}}>
        <Text style={{fontSize: s(21), fontWeight: '700', color: '#fff', textAlign: 'center'}}>{t(lang, 'backToStart')}</Text>
      </TouchableOpacity>
    </View>
  );
}

/** Räknar rätta svar per kategori. */
export function raknaPerKategori(fragor, arRatt) {
  const ut = {};
  fragor.forEach(f => {
    const r = (ut[f.category] = ut[f.category] || {ratt: 0, antal: 0});
    r.antal += 1;
    r.ratt += arRatt(f) ? 1 : 0;
  });
  return ut;
}
