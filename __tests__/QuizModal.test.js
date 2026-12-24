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

jest.mock('../src/utils/sound', () => ({
  playClick: jest.fn(),
  playCorrect: jest.fn(),
  playWrong: jest.fn(),
  playSuccess: jest.fn(),
  initSounds: jest.fn(),
}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {TouchableOpacity, Text} from 'react-native';
import QuizModal from '../src/components/QuizModal';
import {playCorrect, playWrong} from '../src/utils/sound';

function makeLocation(overrides = {}) {
  return {
    id: 'loc1',
    title: {sv: 'Testplats'},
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
    ...overrides,
  };
}

function renderModal(props = {}) {
  let renderer;
  act(() => {
    renderer = TestRenderer.create(
      <QuizModal
        visible
        location={makeLocation()}
        lang="sv"
        completedIds={new Set()}
        isOnLocation={false}
        onClose={jest.fn()}
        onCompleteQuestion={jest.fn()}
        soundEnabled
        {...props}
      />,
    );
  });
  return renderer.root;
}

function getAllText(root) {
  return root.findAllByType(Text).map(n => {
    const c = n.props.children;
    if (Array.isArray(c)) { return c.filter(Boolean).map(String).join(''); }
    return String(c);
  });
}

function pressButton(root, text) {
  const buttons = root.findAllByType(TouchableOpacity);
  for (const btn of buttons) {
    const label = getAllText(btn).join('');
    if (label === text && btn.props.onPress) {
      act(() => btn.props.onPress());
      return true;
    }
  }
  return false;
}

describe('QuizModal', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });

  afterEach(() => {
    act(() => {
      jest.runAllTimers();
    });
    jest.useRealTimers();
  });

  test('plays correct sound and calls onCompleteQuestion when answering right', () => {
    const onComplete = jest.fn();
    const root = renderModal({onCompleteQuestion: onComplete});

    expect(pressButton(root, 'Stortorget')).toBe(true);
    expect(onComplete).toHaveBeenCalledWith('loc1:q1');
    expect(playCorrect).toHaveBeenCalled();
  });

  test('visar 30 poäng på plats', () => {
    const root = renderModal({isOnLocation: true});
    expect(getAllText(root)).toContain('Du är på plats: 30 poäng!');

    pressButton(root, 'Stortorget');
    act(() => jest.runAllTimers());

    const texts = getAllText(root);
    expect(texts).toContain('+30 poäng');
  });

  test('visar 10 poäng när man inte är på plats', () => {
    const root = renderModal({isOnLocation: false});

    pressButton(root, 'Stortorget');
    act(() => jest.runAllTimers());

    const texts = getAllText(root);
    expect(texts).toContain('+10 poäng');
  });

  test('går vidare till nästa fråga på samma plats', () => {
    const plats = makeLocation();
    const q2 = {...plats.questions[0], id: 'q2', prompt: {sv: 'Andra frågan?'}};
    const location = {...plats, questions: [plats.questions[0], q2]};
    const klara = new Set();
    let r;
    const visa = () => (
      <QuizModal
        visible
        location={location}
        lang="sv"
        completedIds={new Set(klara)}
        isOnLocation={false}
        onClose={jest.fn()}
        onCompleteQuestion={id => klara.add(id)}
        soundEnabled
      />
    );
    act(() => {
      r = TestRenderer.create(visa());
    });
    pressButton(r.root, 'Stortorget');
    act(() => r.update(visa()));
    expect(pressButton(r.root, 'Nästa fråga')).toBe(true);
    expect(getAllText(r.root)).toContain('Andra frågan?');
    pressButton(r.root, 'Stortorget');
    act(() => r.update(visa()));
    expect(getAllText(r.root)).toContain('Till kartan');
  });

  test('plays wrong sound on incorrect answer', () => {
    const root = renderModal();

    pressButton(root, 'Lilla torg');
    act(() => jest.runAllTimers());

    expect(playWrong).toHaveBeenCalled();
    expect(getAllText(root)).toEqual(expect.arrayContaining(['Fel svar', 'Rätt svar är:', 'Stortorget']));
  });

  test('avstängd vibration gäller även här', () => {
    const root = renderModal({hapticEnabled: false});
    pressButton(root, 'Stortorget');
    expect(playCorrect).toHaveBeenCalledWith(true, false);
  });

  test('två fel svar i rad leder tillbaka till kartan, inte runt i en ring', () => {
    const plats = makeLocation();
    const root = renderModal({location: {...plats, questions: [plats.questions[0], {...plats.questions[0], id: 'q2'}]}});
    pressButton(root, 'Lilla torg');
    expect(pressButton(root, 'Nästa fråga')).toBe(true);
    pressButton(root, 'Lilla torg');
    expect(getAllText(root)).toContain('Till kartan');
  });
});
