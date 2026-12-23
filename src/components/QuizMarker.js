import React, {useEffect, useMemo, useRef} from 'react';
import {View, Text, Animated, Easing} from 'react-native';
import {Marker} from '@maplibre/maplibre-react-native';
import {useCategories} from '../hooks/useCategories';

const COMPLETED_ICON = String.fromCodePoint(0xe86c); // check_circle outlined
const COMPLETED_COLOR = '#2E7D32';

export default function QuizMarker({coordinate, category, status, size, onPress}) {
  const {getCategoryConfig} = useCategories();
  const scale = useRef(new Animated.Value(1)).current;
  const animation = useRef(null);

  useEffect(() => {
    if (animation.current) {
      animation.current.stop();
      animation.current = null;
    }
    if (status === 'nearby') {
      animation.current = Animated.loop(
        Animated.sequence([
          Animated.timing(scale, {
            toValue: 1.22,
            duration: 700,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(scale, {
            toValue: 1,
            duration: 700,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      );
      animation.current.start();
    } else {
      scale.setValue(1);
    }
    return () => {
      if (animation.current) {
        animation.current.stop();
      }
    };
  }, [status, scale]);

  const config =
    status === 'completed'
      ? {icon: COMPLETED_ICON, color: COMPLETED_COLOR}
      : getCategoryConfig(category);

  const iconSize = size * 0.55;
  const markerStyle = useMemo(
    () => ({
      width: size,
      height: size,
      borderRadius: size / 2,
      backgroundColor: config.color,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: '#fff',
      elevation: 3,
    }),
    [size, config.color],
  );

  const iconStyle = useMemo(
    () => ({
      fontFamily: 'MaterialSymbolsOutlined',
      fontSize: iconSize,
      color: '#fff',
      lineHeight: iconSize * 1.1,
    }),
    [iconSize],
  );

  return (
    <Marker
      lngLat={[coordinate.longitude, coordinate.latitude]}
      onPress={onPress}
      anchor="center">
      <Animated.View style={{transform: [{scale}]}}>
        <View style={markerStyle}>
          <Text style={iconStyle}>{config.icon}</Text>
        </View>
      </Animated.View>
    </Marker>
  );
}
