import React, {useEffect, useRef} from 'react';
import {Animated, Easing, View} from 'react-native';
import {Marker} from '@maplibre/maplibre-react-native';
import {Ikon} from './Delar';
import {FARG, KATEGORIER} from '../tema';

/** En plats på kartan. Pulserar när man är nära, blir grön när den är klar. */
export default function QuizMarker({coordinate, category, status, size, onPress}) {
  const skala = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (status !== 'nearby') {
      skala.setValue(1);
      return undefined;
    }
    const steg = toValue => Animated.timing(skala, {toValue, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true});
    const a = Animated.loop(Animated.sequence([steg(1.2), steg(1)]));
    a.start();
    return () => a.stop();
  }, [status, skala]);

  const klar = status === 'completed';
  const k = KATEGORIER[category] || KATEGORIER.kuriosa;
  return (
    <Marker lngLat={[coordinate.longitude, coordinate.latitude]} onPress={onPress} anchor="center">
      <Animated.View style={{transform: [{scale: skala}]}}>
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: klar ? FARG.ratt : k.farg,
            borderWidth: 3,
            borderColor: status === 'bonus' ? FARG.guld : '#fff',
            alignItems: 'center',
            justifyContent: 'center',
            elevation: 4,
          }}>
          <Ikon kod={klar ? 0xe5ca : k.ikon} storlek={Math.round(size * 0.58)} farg="#fff" />
        </View>
      </Animated.View>
    </Marker>
  );
}
