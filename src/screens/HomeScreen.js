import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing, Image, StatusBar, Text, View} from 'react-native';
import Svg, {Defs, Ellipse, LinearGradient, Path, Rect, Stop} from 'react-native-svg';
import {Knapp, RundKnapp} from '../components/Delar';
import SettingsModal from '../components/SettingsModal';
import {FARG, useMatt} from '../tema';
import {t} from '../utils/i18n';
import {playClick} from '../utils/sound';

// STARTBILDEN. Byt bild genom att byta filen start.jpg (1080 x 2337 punkter).
// Statyn ligger i en egen fil för att kunna röra sig. Har den nya bilden ingen
// sådan figur: sätt STATY till null, så försvinner statyn och noterna.
const BILD = require('../assets/start.jpg');
const STATY = {bild: require('../assets/start_staty.png'), x: 143, y: 173.3, b: 138.7, h: 184.9};
const REF = {b: 390, h: 844, huvuden: 362, fotter: 612}; // mått i bilden

function useVarv(ms) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.timing(v, {toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true}));
    a.start();
    return () => a.stop();
  }, [v, ms]);
  return v;
}

function Not({x, sida, start, dubbel, k}) {
  const v = useVarv(4200);
  const u = Animated.modulo(Animated.add(v, start), 1);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x * k,
        top: 208 * k,
        opacity: u.interpolate({inputRange: [0, 0.15, 0.65, 1], outputRange: [0, 1, 1, 0]}),
        transform: [
          {translateY: u.interpolate({inputRange: [0, 1], outputRange: [0, -100 * k]})},
          {translateX: u.interpolate({inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, 6, 1, 8, 4].map(n => n * sida * k)})},
        ],
      }}>
      <Svg width={28 * k} height={32 * k} viewBox="0 0 28 32">
        <Ellipse cx="6" cy="26" rx="5.6" ry="4.2" fill="#8A5A12" transform="rotate(-20 6 26)" />
        <Path d={dubbel ? 'M10.6 25V4L25 1V22' : 'M10.6 25V4'} stroke="#8A5A12" strokeWidth="2.6" fill="none" />
        {dubbel ? (
          <>
            <Path d="M10 3.6L25.6 0.6V6.6L10 9.6Z" fill="#8A5A12" />
            <Ellipse cx="20.6" cy="23" rx="5.6" ry="4.2" fill="#8A5A12" transform="rotate(-20 20.6 23)" />
          </>
        ) : (
          <Path d="M10.6 4C12 12 18 13 19.5 16C16 9 12 9 10.6 4Z" fill="#8A5A12" />
        )}
      </Svg>
    </Animated.View>
  );
}

function Mas({y, start, storlek, bredd, k}) {
  const v = useVarv(15000);
  const u = Animated.modulo(Animated.add(v, start), 1);
  const slag = Array.from({length: 41}, (_, i) => i / 40);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: y * k,
        left: 0,
        transform: [
          {translateX: u.interpolate({inputRange: [0, 1], outputRange: [-60, bredd + 60]})},
          {translateY: u.interpolate({inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, 7, 0, 7, 0]})},
        ],
      }}>
      <Svg width={42 * storlek * k} height={44 * storlek * k} viewBox="0 0 42 44">
        <Path d="M4 20L13 21C18 17 27 17 31 19A4 4 0 0 1 37 20L42 22L37 23.4C32 27 18 28 12 24L4 26Z" fill="#fff" />
        <Path d="M37 20L42 22L37 23.4Z" fill="#E8A33C" />
      </Svg>
      <Animated.View
        style={{
          position: 'absolute',
          transform: [{scaleY: u.interpolate({inputRange: slag, outputRange: slag.map((_, i) => (i % 2 ? -0.7 : 1))})}],
        }}>
        <Svg width={42 * storlek * k} height={44 * storlek * k} viewBox="0 0 42 44">
          <Path d="M27 21C22 10 16 4 8 1C12 9 13 16 17 22Z" fill="#EDF1F3" />
          <Path d="M8 1C10 5 11 8 12 11L16 7C13 4 11 2 8 1Z" fill="#8FA3B0" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

function Staty({k}) {
  const v = useVarv(1000);
  return (
    <Animated.Image
      source={STATY.bild}
      style={{
        position: 'absolute',
        left: STATY.x * k,
        top: STATY.y * k,
        width: STATY.b * k,
        height: STATY.h * k,
        // Gungar runt foten som statyn står på
        transform: [
          {translateX: -20 * k},
          {translateY: 82 * k},
          {rotate: v.interpolate({inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: ['0deg', '1.9deg', '0deg', '-1.9deg', '0deg']})},
          {translateX: 20 * k},
          {translateY: -82 * k},
        ],
      }}
    />
  );
}

export default function HomeScreen({lang, onLangChange, onStad, onSoffa, soundEnabled, onToggleSound, hapticEnabled, onToggleHaptic}) {
  const {bredd, hojd, s, topp, botten} = useMatt();
  const [installningar, setInstallningar] = useState(false);

  const k = Math.max(bredd / REF.b, hojd / REF.h);
  const knappar = hojd - botten - s(12) - s(80) * 2 - s(14); // knapparnas överkant
  // På korta skärmar flyttas bilden upp så att knapparna inte täcker figurerna, men aldrig så att huvudena når titeln
  const upp = Math.max(Math.min(0, knappar - s(14) - REF.fotter * k), Math.min(0, topp + s(66) - REF.huvuden * k));

  const valj = f => () => {
    playClick(soundEnabled, hapticEnabled);
    f();
  };

  return (
    <View style={{flex: 1, backgroundColor: FARG.bakgrund, overflow: 'hidden'}}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <View style={{position: 'absolute', left: (bredd - REF.b * k) / 2, top: upp, width: REF.b * k, height: REF.h * k}}>
        <Image source={BILD} style={{width: '100%', height: '100%'}} />
        {STATY ? (
          <>
            <Staty k={k} />
            <Not x={118} sida={-1} start={0} dubbel k={k} />
            <Not x={122} sida={-1} start={0.5} k={k} />
            <Not x={236} sida={1} start={0.25} k={k} />
            <Not x={234} sida={1} start={0.75} dubbel k={k} />
          </>
        ) : null}
        <Mas y={112} start={0.1} storlek={1.1} bredd={bredd} k={k} />
        <Mas y={126} start={0.2} storlek={0.85} bredd={bredd} k={k} />
        <Mas y={106} start={0.6} storlek={0.75} bredd={bredd} k={k} />
      </View>
      <Svg style={{position: 'absolute', left: 0, bottom: 0}} width={bredd} height={hojd - knappar + s(36)}>
        <Defs>
          <LinearGradient id="g" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={FARG.bakgrund} stopOpacity="0" />
            <Stop offset="0.35" stopColor={FARG.bakgrund} stopOpacity="0.82" />
            <Stop offset="0.75" stopColor={FARG.bakgrund} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#g)" />
      </Svg>

      <View style={{paddingTop: topp + s(8), paddingHorizontal: s(20), flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          allowFontScaling={false}
          style={{flex: 1, marginRight: s(10), fontSize: s(37), fontWeight: '800', color: '#fff', textShadowColor: 'rgba(0,0,0,0.4)', textShadowOffset: {width: 0, height: 2}, textShadowRadius: 6}}>
          Malmö CityQuiz
        </Text>
        <RundKnapp ikon={0xe8b8} namn={t(lang, 'settingsTitle')} onPress={valj(() => setInstallningar(true))} />
      </View>

      <View style={{position: 'absolute', left: s(20), right: s(20), bottom: botten + s(12), gap: s(14)}}>
        <Knapp ikon={0xe55b} text={t(lang, 'mode1Title')} under={t(lang, 'mode1Sub')} onPress={valj(onStad)} />
        <Knapp ljus ikon={0xe16b} text={t(lang, 'mode2Title')} under={t(lang, 'mode2Sub')} onPress={valj(onSoffa)} />
      </View>

      <SettingsModal
        visible={installningar}
        onClose={() => setInstallningar(false)}
        lang={lang}
        onLangChange={onLangChange}
        soundEnabled={soundEnabled}
        onToggleSound={onToggleSound}
        hapticEnabled={hapticEnabled}
        onToggleHaptic={onToggleHaptic}
      />
    </View>
  );
}
