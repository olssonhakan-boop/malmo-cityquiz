import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Animated, ImageBackground, ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {Ikon, Knapp, RundKnapp} from './Delar';
import {FARG, KATEGORIER, useMatt} from '../tema';
import {blanda} from '../utils/innehall';
import {t} from '../utils/i18n';
import {playClick, playCorrect, playWrong} from '../utils/sound';

const pa = (o, lang) => (o ? o[lang] || o.sv || '' : '');

/**
 * En fråga med svar, för både kartan och soffan.
 * fraga = {id, category, prompt, options, correctOptionId, fact}
 */
export default function Fraga({fraga, plats, raknare, bonus, poang, nastaText, lang, onSvar, onNasta, onStang, soundEnabled, hapticEnabled}) {
  const {s, topp, botten, hojd} = useMatt();
  const [valt, setValt] = useState(null);
  const pop = useRef(new Animated.Value(0)).current;
  const rulla = useRef(null);
  const alternativ = useMemo(() => blanda(fraga.options), [fraga.options]);
  const k = KATEGORIER[fraga.category] || KATEGORIER.kuriosa;

  useEffect(() => {
    setValt(null);
    pop.setValue(0);
  }, [fraga.id, pop]);

  function svara(id) {
    if (valt) {
      return;
    }
    const ratt = id === fraga.correctOptionId;
    setValt(id);
    rulla.current?.scrollTo?.({y: 0, animated: false});
    (ratt ? playCorrect : playWrong)(soundEnabled, hapticEnabled);
    onSvar(ratt);
    Animated.spring(pop, {toValue: 1, friction: 5, tension: 80, useNativeDriver: true}).start();
  }

  const text = id => pa(fraga.options.find(o => o.id === id)?.label, lang);
  const ratt = valt === fraga.correctOptionId;
  const kort = {backgroundColor: FARG.papper, borderRadius: s(20), padding: s(18)};
  const svar = {borderRadius: s(18), minHeight: s(60), paddingVertical: s(12), paddingHorizontal: s(12), alignItems: 'center', justifyContent: 'center'};
  const svarstext = {fontSize: s(21), lineHeight: s(26), fontWeight: '700', textAlign: 'center'};

  return (
    <ImageBackground source={valt ? k.vav : k.fraga} style={{flex: 1, backgroundColor: k.farg}} imageStyle={{height: s(844), bottom: undefined}}>
      <View style={{paddingTop: topp + s(6), paddingHorizontal: s(18), flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
        <RundKnapp
          ikon={0xe5cd}
          namn={t(lang, 'close')}
          onPress={() => {
            playClick(soundEnabled, hapticEnabled);
            onStang();
          }}
        />
        {raknare ? (
          <View style={{backgroundColor: 'rgba(20,34,47,0.82)', borderRadius: s(20), paddingHorizontal: s(16), paddingVertical: s(7)}}>
            <Text style={{color: '#fff', fontSize: s(19), fontWeight: '700'}}>{raknare}</Text>
          </View>
        ) : null}
        <View style={{width: s(50)}} />
      </View>

      <ScrollView ref={rulla} style={{flex: 1}} contentContainerStyle={{flexGrow: 1, paddingHorizontal: s(20), paddingBottom: s(14)}} showsVerticalScrollIndicator={false}>
        {!valt ? (
          <>
            {/* Plats för bilden. Mindre på korta skärmar, så att alla svar syns. */}
            <View style={{height: Math.max(s(70), Math.min(s(364) - topp - s(56), hojd - topp - botten - s(56) - s(470)))}} />
            <View style={kort}>
              {plats ? <Text style={{fontSize: s(18), fontWeight: '700', color: k.farg, textAlign: 'center', marginBottom: s(4)}}>{plats}</Text> : null}
              <Text style={{fontSize: s(25), lineHeight: s(31), fontWeight: '800', color: FARG.text, textAlign: 'center'}}>{pa(fraga.prompt, lang)}</Text>
              {bonus ? <Text style={{fontSize: s(18), fontWeight: '700', color: FARG.ratt, textAlign: 'center', marginTop: s(6)}}>{bonus}</Text> : null}
            </View>
            {alternativ.map(o => (
              <TouchableOpacity
                key={o.id}
                activeOpacity={0.8}
                onPress={() => svara(o.id)}
                style={[svar, {backgroundColor: FARG.papper, marginTop: s(11), borderBottomWidth: 4, borderBottomColor: 'rgba(0,0,0,0.25)'}]}>
                <Text style={[svarstext, {color: FARG.text}]}>{pa(o.label, lang)}</Text>
              </TouchableOpacity>
            ))}
          </>
        ) : (
          <View style={{flex: 1, justifyContent: 'center'}}>
            <Animated.View
              style={{
                alignSelf: 'center',
                width: s(116),
                height: s(116),
                borderRadius: s(58),
                borderWidth: s(6),
                borderColor: FARG.papper,
                backgroundColor: ratt ? FARG.ratt : FARG.fel,
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{scale: pop}],
              }}>
              <Ikon kod={ratt ? 0xe5ca : 0xe5cd} storlek={s(84)} farg="#fff" />
            </Animated.View>
            <Text style={{fontSize: s(37), fontWeight: '800', color: '#fff', textAlign: 'center', marginTop: s(14)}}>{t(lang, ratt ? 'correct' : 'wrong')}</Text>
            {ratt && poang ? <Text style={{fontSize: s(28), fontWeight: '800', color: FARG.ljusguld, textAlign: 'center'}}>{`+${poang} ${t(lang, 'points')}`}</Text> : null}
            {!ratt ? <Text style={{fontSize: s(20), fontWeight: '600', color: '#fff', textAlign: 'center', marginTop: s(10)}}>{t(lang, 'rightAnswerIs')}</Text> : null}
            <View style={[svar, {backgroundColor: FARG.ratt, marginTop: s(ratt ? 20 : 8), borderWidth: 2, borderColor: FARG.papper}]}>
              <Text style={[svarstext, {color: '#fff'}]}>{text(fraga.correctOptionId)}</Text>
            </View>
            {fraga.fact ? (
              <View style={[kort, {marginTop: s(18)}]}>
                <Text style={{fontSize: s(19), fontWeight: '800', color: k.farg, marginBottom: s(4)}}>{t(lang, 'funFact')}</Text>
                <Text style={{fontSize: s(20), lineHeight: s(28), color: FARG.text}}>{pa(fraga.fact, lang)}</Text>
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>
      {valt ? (
        <View style={{paddingHorizontal: s(20), paddingBottom: botten + s(12)}}>
          <Knapp
            text={nastaText}
            onPress={() => {
              playClick(soundEnabled, hapticEnabled);
              onNasta();
            }}
          />
        </View>
      ) : (
        <View style={{height: botten}} />
      )}
    </ImageBackground>
  );
}
