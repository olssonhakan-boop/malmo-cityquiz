// Går igenom hela appen som en användare: start, språk, kategorier, hjälp, karta och soffan.
const mockLager = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(k => Promise.resolve(mockLager[k] ?? null)),
    setItem: jest.fn((k, v) => {
      mockLager[k] = v;
      return Promise.resolve();
    }),
    multiGet: jest.fn(ks => Promise.resolve(ks.map(k => [k, mockLager[k] ?? null]))),
    multiRemove: jest.fn(() => Promise.resolve()),
  },
}));
jest.mock('../src/utils/sound', () => ({playClick: jest.fn(), playCorrect: jest.fn(), playWrong: jest.fn(), playSuccess: jest.fn()}));
jest.mock('@react-native-community/geolocation', () => ({__esModule: true, default: {watchPosition: jest.fn(), clearWatch: jest.fn()}}));
jest.mock('@maplibre/maplibre-react-native', () => {
  const Ruta = ({children}) => children ?? null;
  return {__esModule: true, Map: Ruta, Camera: () => null, Marker: Ruta, GeoJSONSource: Ruta, Layer: () => null};
});

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {BackHandler, Text, TouchableOpacity} from 'react-native';
import App from '../App';

const inbyggt = require('../data/fragor.json').fragor;
const texter = r => r.findAllByType(Text).map(n => [n.props.children].flat().join(''));
const tryck = (r, text) => {
  const b = r.findAllByType(TouchableOpacity).find(x => texter(x).includes(text));
  if (!b) {
    throw new Error(`Hittar inte "${text}". På skärmen: ${texter(r).join(' | ')}`);
  }
  act(() => b.props.onPress());
};

async function starta() {
  let r;
  await act(async () => {
    r = TestRenderer.create(<App />);
  });
  return r;
}

let bakat;
beforeEach(() => {
  jest.useFakeTimers();
  Object.keys(mockLager).forEach(k => delete mockLager[k]);
  global.fetch = jest.fn(() => Promise.reject(new Error('utan nät')));
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, f) => {
    bakat = f;
    return {remove: () => {}};
  });
});
afterEach(() => {
  act(() => jest.runOnlyPendingTimers());
  jest.useRealTimers();
});

test('stan: allt är valt, hjälpen visas bara första gången', async () => {
  const app = await starta();
  tryck(app.root, 'Quiz på stan');
  expect(texter(app.root)).toEqual(expect.arrayContaining(['Historia', 'Arkitektur & konst', 'Kultur & personer', 'Mat & kuriosa']));
  tryck(app.root, 'Mat & kuriosa');
  await act(async () => tryck(app.root, 'Starta'));
  expect(texter(app.root)).toContain('Så fungerar det');
  await act(async () => tryck(app.root, 'Till kartan'));
  expect(texter(app.root)).toContain('platser klara');
  expect(texter(app.root).some(t => t.startsWith('Fler frågor ('))).toBe(true);
  act(() => expect(bakat()).toBe(true));
  tryck(app.root, 'Quiz på stan');
  await act(async () => tryck(app.root, 'Starta'));
  expect(texter(app.root)).toContain('platser klara');
  act(() => app.unmount());
});

test('språket sparas', async () => {
  mockLager.malmo_sprak = 'de';
  const app = await starta();
  expect(texter(app.root)).toContain('Quiz in der Stadt');
  act(() => app.unmount());
});

test('soffan: 20 frågor, resultat och en ny omgång', async () => {
  const app = await starta();
  tryck(app.root, 'Quiz i soffan');
  for (let i = 1; i <= 20; i++) {
    const nu = texter(app.root);
    expect(nu).toContain(`Fråga ${i} av 20`);
    const rad = inbyggt.find(r => nu.includes(r[3]) && nu.includes(r[4]));
    tryck(app.root, i <= 14 ? rad[4] : rad[5]);
    expect(texter(app.root)).toContain(i <= 14 ? 'Rätt svar!' : 'Fel svar');
    tryck(app.root, i < 20 ? 'Nästa fråga' : 'Se resultatet');
  }
  expect(texter(app.root)).toEqual(expect.arrayContaining(['Bra jobbat!', '14', 'rätt av 20']));
  tryck(app.root, 'Spela igen');
  expect(texter(app.root)).toContain('Fråga 1 av 20');
  act(() => app.unmount());
});
