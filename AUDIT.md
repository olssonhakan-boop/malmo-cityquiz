# Malmö CityQuiz — kodgenomlysning

Genomförd: 2026-07-18. Fokus: buggar, logiska brister och uppenbara strukturproblem i den aktiva React Native-kodbasen.

## 1. Övergripande läge

Projektet har **två parallella implementationer** i samma repo:

1. **Aktiv JavaScript-kod** (`index.js` → `App.js` → `src/screens/*.js`, `src/components/*.js`, `src/hooks/*.js`, `src/utils/*.js`). Det är denna som startas.
2. **Inaktiv TypeScript-kod** (`index.ts`, `App.tsx`, `src/components/*.tsx`, `src/hooks/*.ts`, `src/utils/*.ts`) som avser Expo och/eller en nyare arkitektur. Den importeras inte av `index.js`/`App.js`.

Konsekvens: risk att man råkar redigera fel fil, och att föråldrade filer lämnas kvar och skapar förvirring. `PROJEKTLOGG.md` (rad 80) nämner också att "lokal kod är INTE pushad till GitHub ännu", men `git status` är rent nu — det tyder på att både gammal och ny kod ligger i repot samtidigt.

## 2. Bygg- och verktygsproblem

| Problem | Konsekvens | Plats |
|---------|------------|-------|
| Node-version 20.18.1 men paket kräver `>=20.19.4` | `EBADENGINE`-varningar vid `npm ci`. Kan ge oförutsägbara beteenden. | `package-lock.json` / `npm ci` |
| `jest.config.js` använder `preset: 'react-native'` | Jest kraschar: "The React Native Jest preset has moved to a separate package." | `jest.config.js` |
| Inget `lint`- eller `typecheck`-script | Ingen snabb återkoppling på fel i CI. | `package.json` scripts |
| `data/README.md` refererar `npm run validate:content` | Scriptet finns inte i `package.json`. | `data/README.md` |
| `npx tsc --noEmit` misslyckas massivt | `tsconfig.json` verkar inte slås på (`Cannot use JSX`); `node_modules/@types/node` konflikterar med `lib.dom.d.ts`; Expo-beroenden (`expo-location`, `expo`) saknas; `quizData.ts` försöker importera JSON utan `resolveJsonModule`. | `src/**/*.ts`, `src/**/*.tsx` |
| `postinstall: node scripts/apply-patches.js` | Patchar `node_modules` efter varje install — nödvändigt lokalt, men bryter hermetic byggen i CI. | `package.json`, `scripts/apply-patches.js` |

ESLint-rapporter: **8 errors, 45 warnings** i den aktiva JS-koden, främst:
- `react-hooks/exhaustive-deps` i `QuizModal.js`, `QuizModal.tsx`, `useLocations.js`, `useQuestions.js`, `MapScreen.js`, `SofaScreen.js`.
- `no-unused-vars` i `MapScreen.js`, `SelectScreen.js`, `quizData.ts`.
- Många `react-native/no-inline-styles`.

## 3. Strukturella / datarelaterade brister

### 3.1 Två olika dataformat

- `data/quizLocations.json` (används av `validate-content.mjs` och `src/utils/quizData.ts`) innehåller `summary`, `instruction`, `imageAssetId`/`imageUri`, och frågetyperna `multiple-choice`, `true-false`, `sort-order`, `find-detail`.
- `quizLocations.json` i roten (används av `src/hooks/useLocations.js` och den aktiva appen) saknar `summary`/`instruction`, använder `questionImageLocal`, och innehåller en äldre uppsättning platser (`malmo-historia-fri` istället för `malmo-history`).
- `questions.json` (används av `SofaScreen.js`) är ett **tredje**, legacy-format med `question`, `options[lang]` och `correctAnswer[lang]`.

Konsekvens: samma app har tre sanningar om innehållet. `data/` är korrekt enligt validering, men appen använder rot-filerna.

### 3.2 Citywide-/sofffrågor nårs inte

- `MapScreen.js` beräknar `freeLocations` men **renderar aldrig** `FreeQuestionsPanel` (den är importerad men inte använd).
- `FreeQuestionsPanel` ligger därmed outnyttjad.
- `SofaScreen.js` finns men är inte riktigt kopplad till nya `data/`; den använder `questions.json` med ett helt annat format.

### 3.3 `questionImageLocal` saknar mappning

- `quizLocations.json` (rot) anger `questionImageLocal: "quizfototest"` (`karl-x-gustav` / `photo-test`).
- `src/utils/questionImages.js` använder `require.context('../../assets/questions', ...)`.
- Bildfilen `quizfototest.jpg` ligger i `assets/images/`, inte `assets/questions/`, så den kommer inte laddas.

### 3.4 `quizImageAssets.ts` bara för en bild

- `resolveQuizImageSource` hanterar `imageAssetId`/`imageUri`, men `quizImageAssets` innehåller endast `malmo-history-detail`.
- Används inte av den aktiva JS-koden.

## 4. Logiska buggar och svagheter

### 4.1 Geofencing saknas i praktiken

- `MapScreen.js` beräknar avstånd och status (`locked`, `nearby`, `unlocked`, `completed`) men **låter användaren öppna och besvara vilken markör som helst** oavsett avstånd.
- `QuizModal.js` tar inte emot `distanceMeters`, `isUnlocked` eller `canForceOpen`; det finns ingen "force open"-dialog och inget avståndsblock.
- `QuizModal.tsx` har den logiken, men används inte.

### 4.2 Kategorier i UI matchar inte data

- `CategoryScreen.js` och `InfoScreen.js` hårdkodar kategorierna `kandisar`, `historia`, `platser`.
- De faktiska platserna i `quizLocations.json` (rot) har kategorierna `historia`, `kuriosa`, `kultur`, `arkitektur`.
- Resultat: väljer man `kandisar` eller `platser` får man inga markörer på kartan.

### 4.3 Cluster-markörer går inte att trycka på

- `MapScreen.js` renderar `<ClusterMarker ... onPress={() => {}} />`. Det gör inget — användaren kan inte zooma in eller expandera ett kluster.

### 4.4 `SortOrder` i `QuizModal.js` saknar resultatsammanfattning

- `answered && question.type !== 'sort-order'` döljer `ResultArea` för sorteringsfrågor.
- Självaste `SortOrder`-komponenten visar färger på alternativ, men det finns ingen tydlig "Rätt/Fel"-summering eller fact-visning direkt efter svar.

### 4.5 `InfoScreen.js` text är hårdkodad per språk

- Närhetskriteriet byggs manuellt med `lang === 'sv' ? 'Svara rätt på plats och få ' : ...` istället för att använda `i18n`-strängen `infoProximityDesc` (som har `{bold}`-platshållare).
- Det är svårtunderhållt och riskerar att inte stämma överens med övriga översättningar.

### 4.6 `MapScreen.js` hardkodade bottom labels på svenska

- `Poäng`, `Avklarade`, `Kvar` är hårdkodade trots att språkväljaren kan ändra `lang`.

### 4.7 `SofaScreen.js` jämför lokaliserade strängar för rätt/fel

- `handleAnswer` gör `opt === loc(q.correctAnswer, lang)`.
- Om översättningarna ändras eller om alternativen innehåller skiljetecken/mellanslag kan samma innehåll tolkas som fel.
- Dessutom stödjer `SofaScreen.js` inte nya `options`-formatet (array av objekt med `label`).

### 4.8 `MapScreen.js` score kan bli `NaN`

- `parseInt(scoreVal, 10)` på `null` (första start) ger `NaN`.
- Ingen fallback till `0` om AsyncStorage returnerar `null`.

### 4.9 `useLocations.js` / `useQuestions.js` `useEffect`-beroenden

- ESLint varnar för saknade beroenden (`load`). Det kan leda till att effekten körs med en gammal funktionsreferens om koden ändras.

### 4.10 `apply-patches.js` är skört

- Patch 1 söker efter exakt text i `ReactNative-application.cmake`. Uppdaterar React Native filen kan bryta patchen.
- Patch 2 skapar en C++-stubb. Om ny arkitektur verkligen är påslagen (`newArchEnabled`-kommentaren i `gradle.properties` säger "New Architecture körs alltid") kan den här stubben vara otillräcklig eller onödig.

## 5. Plattforms- och byggrelaterade risker

### 5.1 iOS är inte hanterad

- GPS-behörighet använder `PermissionsAndroid` (Android-only). iOS-användare får ingen förfrågan.
- `react-native-maps` använder `provider="google"`. På iOS kräver det Google Maps SDK-pod; annars riskerar appen att krascha.

### 5.2 Release-signering

- `android/app/build.gradle` använder debug-keystore även för `release`. Måste bytas innan Play Store.

### 5.3 Dubblerade ljudresurser

- Ljud finns både i `android/app/src/main/res/raw/` och `android/app/src/main/assets/sounds/` (och `assets/sounds/`). Det ökar APK-storleken.

### 5.4 `metro.config.js`-workaround

- `enhanceMiddleware` tvingar `accept: 'application/javascript'`. Det är en workaround för OkHttp/Windows men kan påverka debug-funktioner.

## 6. UI/UX-problem

- `MarkerTestScreen.js` är temporär och ska raderas (noterat i `PROJEKTLOGG.md`).
- `SelectScreen.js` har kategori-UI (`showCats`, `selectedCats`, `toggleCategory`) som är definerat men **aldrig renderas**.
- `HomeScreen.js` tar emot `soundEnabled`/`hapticEnabled` men exponerar inga toggles.
- `SettingsModal.js` nollställer vissa nycklar (`malmo_progress`, `malmo_score`, `malmo-cityquiz-completed-*`) men raderar inte cachedata (`malmo_locations_cache` etc.).
- `MapLegend.tsx`, `TourPicker.tsx`, `LanguageSelector.tsx` är välskrivna men **används inte** av den aktiva appen.

## 7. Rekommendationer (prioriterade)

1. **Rensa upp dualiteten**
   - Bestäm om appen ska vara JS eller TS. Ta bort `index.ts`, `App.tsx` och de oanvända TS-komponenterna/hooksen, ELLER migrera aktivt till TS-koden.
   - Ta bort `MarkerTestScreen.js` och `SofaScreen.js` om de inte ska vara med i MVP, eller koppla dem korrekt.

2. **Ena datakällan**
   - Låt `useLocations.js` läsa `data/quizLocations.json` via `src/utils/quizData.ts` (som redan normaliserar och validerar).
   - Ersätt `questions.json` med data från `data/quizLocations.json` även för sofffrågor.
   - Lägg till `npm run validate:content` i `package.json`.

3. **Implementera geofencing**
   - Använd `distanceMeters`, `isUnlocked` och `canForceOpen` från `QuizModal.tsx` (eller bygg motsvarande i JS).
   - Låt `MapScreen` faktiskt blockera fjärran platser eller visa "force open"-dialog.

4. **Fixa kategorifiltret**
   - Synka `CategoryScreen`/`InfoScreen` med kategorierna i `categories.json`/`quizLocations.json`.

5. **Gör citywide-frågor tillgängliga**
   - Rendera `FreeQuestionsPanel` (eller skicka sofffrågor till `SofaScreen`).

6. **Fixa ESLint-fel och lägg till CI-script**
   - Lägg till `lint`, `typecheck` och uppdatera `jest.config.js` till `@react-native/jest-preset`.
   - Åtgärda `react-hooks/exhaustive-deps`.

7. **iOS-stöd**
   - Lägg till `react-native-permissions` eller hantera iOS location permission.
   - Anpassa `react-native-maps` provider för iOS, eller installera Google Maps SDK.

8. **Release-readiness**
   - Byt `signingConfig` i `release` till en egen keystore.
   - Ta bort/rens dubblerade ljudresurser.

---

*Observera: `node_modules` installerades temporärt för att köra `eslint`, `tsc` och `jest` under denna genomlysning. Ingen källkodsändring har gjorts.*
