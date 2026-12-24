jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    multiGet: jest.fn(),
  },
}));

jest.mock('react-native-sound-player', () => ({
  __esModule: true,
  default: {
    playSoundFile: jest.fn(),
    addEventListener: jest.fn(() => ({remove: jest.fn()})),
    playUrl: jest.fn(),
  },
}));

jest.mock('react-native-haptic-feedback', () => ({
  __esModule: true,
  default: {trigger: jest.fn()},
  HapticFeedbackTypes: {
    notificationSuccess: 'notificationSuccess',
    notificationError: 'notificationError',
    impactLight: 'impactLight',
  },
}));

jest.mock('../src/utils/sound', () => ({
  playClick: jest.fn(),
  playCorrect: jest.fn(),
  playWrong: jest.fn(),
  playSuccess: jest.fn(),
  initSounds: jest.fn(),
}));

jest.mock('@maplibre/maplibre-react-native', () => {
  const React = require('react');
  const {View} = require('react-native');
  const Ruta = ({children}) => React.createElement(View, {}, children);
  return {__esModule: true, Map: Ruta, Camera: () => null, Marker: Ruta, GeoJSONSource: Ruta, Layer: () => null};
});

jest.mock('../src/components/QuizMarker', () => ({
  __esModule: true,
  default: function QuizMarker(props) {
    const React = require('react');
    const {View} = require('react-native');
    return React.createElement(View, {style: {}, onPress: props.onPress});
  },
}));

jest.mock('../src/components/ClusterMarker', () => ({
  __esModule: true,
  default: function ClusterMarker() {
    const React = require('react');
    const {View} = require('react-native');
    return React.createElement(View, {});
  },
}));

jest.mock('../src/components/FreeQuestionsPanel', () => ({
  __esModule: true,
  default: function FreeQuestionsPanel() {
    const React = require('react');
    const {View} = require('react-native');
    return React.createElement(View, {});
  },
}));

jest.mock('@react-native-community/geolocation', () => ({
  __esModule: true,
  default: {
    watchPosition: jest.fn(() => 1),
    clearWatch: jest.fn(),
    getCurrentPosition: jest.fn(),
  },
}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {Text, TouchableOpacity, PermissionsAndroid} from 'react-native';
import MapScreen from '../src/screens/MapScreen';
import QuizModal from '../src/components/QuizModal';

const testLocation = {
  id: 'loc1',
  title: {sv: 'Testplats', en: 'Test place'},
  latitude: 55.605,
  longitude: 13.0038,
  category: 'historia',
  questions: [
    {
      id: 'q1',
      category: 'historia',
      type: 'multiple-choice',
      prompt: {sv: 'Vad heter torget?'},
      options: [
        {id: 'a', label: {sv: 'Stortorget'}},
        {id: 'b', label: {sv: 'Lilla torg'}},
      ],
      correctOptionId: 'a',
      fact: {sv: 'Sant!'},
    },
  ],
};

jest.mock('../src/hooks/useLocations', () => ({
  __esModule: true,
  useLocations: () => ({
    locations: [testLocation],
    loading: false,
    error: null,
    reload: jest.fn(),
  }),
  makeProgressId: (a, b) => `${a}:${b}`,
  isLocationComplete: (location, completedIds) =>
    location.questions.every(q => completedIds.has(`${location.id}:${q.id}`)),
}));

function getAllText(root) {
  return root.findAllByType(Text).map(n => {
    const c = n.props.children;
    if (Array.isArray(c)) { return c.filter(Boolean).map(String).join(''); }
    return String(c);
  });
}

describe('MapScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    PermissionsAndroid.request = jest.fn(() => new Promise(() => {}));
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  test('poängen sparas, och när allt är klart visas resultatet', async () => {
    let renderer;
    await act(async () => {
      renderer = TestRenderer.create(
        <MapScreen lang="sv" selectedCategories={[]} onGoHome={jest.fn()} onGoInfo={jest.fn()} soundEnabled hapticEnabled />,
      );
    });
    const root = renderer.root;
    expect(getAllText(root)).toContain('0 av 1');

    act(() => root.findAll(n => n.props.status === 'far')[0].props.onPress());
    act(() => root.findByType(QuizModal).props.onCompleteQuestion('loc1:q1'));
    expect(getAllText(root)).toEqual(expect.arrayContaining(['10', '1 av 1']));
    act(() => root.findByType(QuizModal).props.onClose());
    expect(getAllText(root)).toEqual(expect.arrayContaining(['Du har klarat allt!', '10', 'Spela igen']));

    // Spela igen: frågorna öppnas på nytt, poängen är kvar
    const igen = root.findAllByType(TouchableOpacity).find(b => getAllText(b).includes('Spela igen'));
    act(() => igen.props.onPress());
    expect(getAllText(root)).toEqual(expect.arrayContaining(['10', '0 av 1']));
    act(() => renderer.unmount());
  });
});
