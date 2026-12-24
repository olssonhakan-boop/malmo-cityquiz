// Små delar som alla skärmar använder, så att de ser likadana ut.
import React from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import {FARG, useMatt} from '../tema';

export function Ikon({kod, storlek, farg}) {
  return (
    <Text
      allowFontScaling={false}
      style={{fontFamily: 'MaterialSymbolsOutlined', fontSize: storlek, lineHeight: storlek * 1.1, color: farg}}>
      {typeof kod === 'number' ? String.fromCodePoint(kod) : kod}
    </Text>
  );
}

/** Stor knapp. Med ikon och undertext blir den ett val på startsidan. */
export function Knapp({text, under, ikon, ljus, onPress, disabled}) {
  const {s} = useMatt();
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={disabled}
      style={{
        backgroundColor: ljus ? FARG.papper : FARG.guld,
        opacity: disabled ? 0.45 : 1,
        borderRadius: s(20),
        borderBottomWidth: 4,
        borderBottomColor: 'rgba(0,0,0,0.28)',
        minHeight: s(under ? 80 : 62),
        paddingHorizontal: s(20),
        paddingVertical: s(10),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: under ? 'flex-start' : 'center',
        gap: s(14),
      }}>
      {ikon ? <Ikon kod={ikon} storlek={s(40)} farg={FARG.text} /> : null}
      <View style={{flexShrink: 1}}>
        <Text style={{fontSize: s(23), fontWeight: '800', color: FARG.text}}>{text}</Text>
        {under ? <Text style={{fontSize: s(18), color: FARG.text}}>{under}</Text> : null}
      </View>
    </TouchableOpacity>
  );
}

export function RundKnapp({ikon, onPress, namn}) {
  const {s} = useMatt();
  const d = s(50);
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={namn}
      style={{
        width: d,
        height: d,
        borderRadius: d / 2,
        backgroundColor: 'rgba(20,34,47,0.82)',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Ikon kod={ikon} storlek={s(28)} farg="#fff" />
    </TouchableOpacity>
  );
}
