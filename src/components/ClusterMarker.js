import React from 'react';
import {Text, View} from 'react-native';
import {Marker} from '@maplibre/maplibre-react-native';
import {FARG} from '../tema';

/** Flera platser nära varandra. Siffran visar hur många, ett tryck zoomar in. */
export default function ClusterMarker({coordinate, count, size, onPress}) {
  return (
    <Marker lngLat={[coordinate.longitude, coordinate.latitude]} onPress={onPress} anchor="center">
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: FARG.guld,
          borderWidth: 3,
          borderColor: '#fff',
          alignItems: 'center',
          justifyContent: 'center',
          elevation: 5,
        }}>
        <Text allowFontScaling={false} style={{fontSize: Math.round(size * 0.48), fontWeight: '800', color: FARG.text}}>
          {count}
        </Text>
      </View>
    </Marker>
  );
}
