import React from 'react';
import {Text, TouchableOpacity} from 'react-native';
import {Ikon} from './Delar';
import {FARG, useMatt} from '../tema';
import {t} from '../utils/i18n';

/** Knappen till frågorna som inte hör till någon plats. Försvinner när alla är besvarade. */
export default function FreeQuestionsPanel({kvar, lang, nederkant, onPress}) {
  const {s} = useMatt();
  if (kvar === 0) {
    return null;
  }
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={{
        position: 'absolute',
        right: s(14),
        bottom: nederkant + s(14),
        flexDirection: 'row',
        alignItems: 'center',
        gap: s(8),
        backgroundColor: FARG.guld,
        borderRadius: s(26),
        paddingVertical: s(11),
        paddingHorizontal: s(16),
        elevation: 6,
      }}>
      <Ikon kod={0xe8fd} storlek={s(26)} farg={FARG.text} />
      <Text style={{fontSize: s(18), fontWeight: '800', color: FARG.text}}>{`${t(lang, 'freeQuestions')} (${kvar})`}</Text>
    </TouchableOpacity>
  );
}
