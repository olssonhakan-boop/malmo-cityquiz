import {byggPlatser, arDugligt, lasCsv, valjKategorier} from '../src/utils/innehall';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {getItem: jest.fn(() => Promise.resolve(null)), setItem: jest.fn(() => Promise.resolve())},
}));

const inbyggt = require('../data/fragor.json');
const rubrik = ['Visa', 'Plats', 'Kategori', 'Fråga', 'Rätt svar', 'Fel svar 1', 'Fel svar 2', 'Fel svar 3', 'Visste du att'];
const ark = (...rader) => ({
  fragor: [rubrik, ...rader],
  platser: [['Plats', 'Latitud', 'Longitud'], ['Överallt', '', ''], ['Torget', '55,606133', '13,000244'], ['Utan läge', '', '']],
  engelska: [[]],
  tyska: [[]],
});

describe('frågorna som följer med i appen', () => {
  const platser = byggPlatser(inbyggt);
  const fragor = platser.flatMap(p => p.questions);

  test('alla rader går att använda', () => {
    expect(fragor).toHaveLength(inbyggt.fragor.length - 1);
    expect(new Set(fragor.map(q => q.id)).size).toBe(fragor.length);
    expect(arDugligt(platser)).toBe(true);
  });

  test('alla platser ligger i Malmö', () => {
    const medLage = platser.filter(p => p.latitude !== null);
    expect(medLage).toHaveLength(16);
    medLage.forEach(p => {
      expect(p.latitude).toBeGreaterThan(55.59);
      expect(p.latitude).toBeLessThan(55.62);
      expect(p.longitude).toBeGreaterThan(12.96);
      expect(p.longitude).toBeLessThan(13.02);
    });
  });

  test('inga två svar är lika på något språk', () => {
    for (const q of fragor) {
      for (const l of ['sv', 'en', 'de']) {
        const svar = q.options.map(o => o.label[l]);
        expect(svar.every(Boolean)).toBe(true);
        expect(new Set(svar).size).toBe(svar.length);
        expect(q.prompt[l]).toBeTruthy();
      }
    }
  });
});

describe('kategorierna', () => {
  test('alla fyra har frågor', () => {
    const antal = {};
    byggPlatser(inbyggt).forEach(p => p.questions.forEach(q => (antal[q.category] = (antal[q.category] || 0) + 1)));
    expect(antal).toEqual({historia: 13, arkitektur: 11, kultur: 8, kuriosa: 10});
  });
});

describe('kalkylarket', () => {
  test('CSV med citattecken, kommatecken och radbrytning', () => {
    expect(lasCsv('a,"b, c","d ""e""\nf"\r\n1,2,3\n')).toEqual([['a', 'b, c', 'd "e"\nf'], ['1', '2', '3']]);
  });

  test('svenska decimaltecken och färre svar fungerar', () => {
    const [p] = byggPlatser(ark(['Ja', 'Torget', 'historia', 'Fråga?', 'A', 'B', '', '', 'Fakta']));
    expect(p.latitude).toBeCloseTo(55.606133);
    expect(p.questions[0].options.map(o => o.label.sv)).toEqual(['A', 'B']);
    expect(p.questions[0].fact.sv).toBe('Fakta');
  });

  test('dolda och trasiga rader hoppas över', () => {
    const p = byggPlatser(
      ark(
        ['Nej', 'Torget', 'historia', 'Dold?', 'A', 'B', '', '', ''],
        ['Ja', 'Torget', 'historia', 'Inget fel svar?', 'A', '', '', '', ''],
        ['Ja', 'Torget', 'historia', 'Samma svar?', 'A', 'A', '', '', ''],
        ['Ja', 'Okänd', 'historia', 'Okänd plats?', 'A', 'B', '', '', ''],
        ['Ja', 'Utan läge', 'historia', 'Inget läge?', 'A', 'B', '', '', ''],
        [],
        ['Ja', 'Överallt', 'mat', 'Bra?', 'A', 'B', '', '', ''],
      ),
    );
    expect(p).toHaveLength(1);
    expect(p[0].questions[0].prompt.sv).toBe('Bra?');
    expect(arDugligt(p)).toBe(false);
  });

  test('saknad översättning ersätts med svenska', () => {
    const a = ark(['Ja', 'Torget', 'historia', 'Fråga?', 'A', 'B', '', '', '']);
    a.engelska = [[], ['Square', '#N/A', 'Loading...', 'B']];
    const [p] = byggPlatser(a);
    expect(p.questions[0].prompt.en).toBe('Fråga?');
    expect(p.questions[0].options[0].label.en).toBe('A');
    expect(p.title.en).toBe('Square');
  });

  test('kategorival gäller varje fråga', () => {
    const p = byggPlatser(
      ark(['Ja', 'Torget', 'historia', 'Ett?', 'A', 'B', '', '', ''], ['Ja', 'Torget', 'konst', 'Två?', 'A', 'B', '', '', '']),
    );
    expect(valjKategorier(p, ['arkitektur'])[0].questions.map(q => q.prompt.sv)).toEqual(['Två?']);
    expect(valjKategorier(p, ['kuriosa'])).toEqual([]);
    expect(valjKategorier(p, [])).toBe(p);
  });
});

describe('hämtning', () => {
  const csv = rader => rader.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const vanta = () => new Promise(r => setImmediate(r));

  test('ett delat ark ersätter de inbyggda frågorna, ett olåst fel gör det inte', async () => {
    jest.isolateModules(() => {});
    const {hamtaArk} = require('../src/hooks/useLocations');
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    // Inte delat: Google svarar med en inloggningssida
    global.fetch = jest.fn(() => Promise.resolve({ok: true, headers: {get: () => 'text/html'}, text: () => Promise.resolve('<html>')}));
    await hamtaArk();
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    // Delat
    const flik = {370156312: 'fragor', 884176871: 'platser', 500859167: 'engelska', 2078823007: 'tyska'};
    global.fetch = jest.fn(url =>
      Promise.resolve({ok: true, headers: {get: () => 'text/csv'}, text: () => Promise.resolve(csv(inbyggt[flik[url.split('gid=')[1]]]))}),
    );
    await hamtaArk();
    await vanta();
    expect(AsyncStorage.setItem).toHaveBeenCalledTimes(1);
    expect(byggPlatser(JSON.parse(AsyncStorage.setItem.mock.calls[0][1]))).toEqual(byggPlatser(inbyggt));
  });
});
