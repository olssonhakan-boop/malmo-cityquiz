jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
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

jest.mock('../src/utils/questionImages', () => ({
  __esModule: true,
  default: {},
}));

jest.mock('../src/utils/sound', () => ({
  playClick: jest.fn(),
  playCorrect: jest.fn(),
  playWrong: jest.fn(),
  playSuccess: jest.fn(),
  initSounds: jest.fn(),
}));

jest.mock('react-native-maps', () => {
  const React = require('react');
  const {View} = require('react-native');
  function MapView(props) {
    return React.createElement(View, {style: props.style}, props.children);
  }
  function Marker(props) {
    return React.createElement(View, {onPress: props.onPress, style: {}});
  }
  return {__esModule: true, default: MapView, Marker};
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
import {Text, PermissionsAndroid} from 'react-native';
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

describe('MapScreen toast', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    PermissionsAndroid.request = jest.fn(() => new Promise(() => {}));
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  test('shows a toast with +10 points after answering and closing the modal', () => {
    let renderer;
    act(() => {
      renderer = TestRenderer.create(
        <MapScreen
          lang="sv"
          selectedCategories={[]}
          onGoHome={jest.fn()}
          onGoInfo={jest.fn()}
          soundEnabled
        />,
      );
    });
    const root = renderer.root;

    const modal = root.findByType(QuizModal);

    act(() => modal.props.onCompleteQuestion('loc1:q1'));
    act(() => modal.props.onClose());

    act(() => {
      jest.advanceTimersByTime(400);
    });

    const texts = getAllText(root);
    expect(texts.some(t => t.includes('+10'))).toBe(true);
    expect(texts.some(t => t.includes('poäng'))).toBe(true);

    act(() => {
      renderer.unmount();
    });
  });
});
