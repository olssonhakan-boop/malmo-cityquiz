import React, {useState, useEffect, useMemo, useRef} from 'react';
import {Alert, PermissionsAndroid, StatusBar, StyleSheet, Text, View} from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import {Map as Karta, Camera, GeoJSONSource, Layer} from '@maplibre/maplibre-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {getDistance, UNLOCK_RADIUS, NEARBY_RADIUS} from '../utils/geo';
import {t} from '../utils/i18n';
import {useLocations, isLocationComplete, makeProgressId} from '../hooks/useLocations';
import {valjKategorier} from '../utils/innehall';
import {FARG, useMatt} from '../tema';
import {playSuccess} from '../utils/sound';
import {RundKnapp} from '../components/Delar';
import Resultat, {raknaPerKategori} from '../components/Resultat';
import QuizModal, {POANG, POANG_PA_PLATS} from '../components/QuizModal';
import FreeQuestionsPanel from '../components/FreeQuestionsPanel';
import QuizMarker from '../components/QuizMarker';
import ClusterMarker from '../components/ClusterMarker';

const MALMO_CENTER = [13.0, 55.6045]; // longitud, latitud
const KARTSTIL = 'https://tiles.openfreemap.org/styles/liberty'; // fri karta, behöver ingen nyckel
const PROGRESS_KEY = 'malmo_progress';
const SCORE_KEY = 'malmo_score';

// Zoom-nivåer: latitudeDelta → markörsstorlek (0 = dölj)
function getMarkerSize(latitudeDelta) {
  if (latitudeDelta > 0.25) return 0;
  if (latitudeDelta > 0.10) return 30;
  if (latitudeDelta > 0.04) return 42;
  return 48;
}

// Klustringslogik: slår ihop markörer som är nära varandra vid given zoom.
// Använder haversine-avstånd i meter så longitud-skalningen hanteras korrekt.
function clusterLocations(locations, latitudeDelta) {
  const mergeDistance = latitudeDelta * 0.055 * 111000; // meter: ungefär en markörs bredd
  const used = new Set();
  const clusters = [];

  for (let i = 0; i < locations.length; i++) {
    if (used.has(i)) continue;
    const group = [locations[i]];
    used.add(i);
    for (let j = i + 1; j < locations.length; j++) {
      if (used.has(j)) continue;
      const d = getDistance(
        locations[i].latitude,
        locations[i].longitude,
        locations[j].latitude,
        locations[j].longitude,
      );
      if (d < mergeDistance) {
        group.push(locations[j]);
        used.add(j);
      }
    }
    const lat = group.reduce((s, l) => s + l.latitude, 0) / group.length;
    const lng = group.reduce((s, l) => s + l.longitude, 0) / group.length;
    clusters.push({locations: group, latitude: lat, longitude: lng});
  }
  return clusters;
}

function Tal({tal, text}) {
  const {s} = useMatt();
  return (
    <View style={styles.tal}>
      <Text style={{fontSize: s(31), lineHeight: s(36), fontWeight: '800', color: FARG.ljusguld}}>{tal}</Text>
      <Text style={{fontSize: s(17), fontWeight: '600', color: '#fff'}}>{text}</Text>
    </View>
  );
}

export default function MapScreen({lang, selectedCategories, onGoHome, onGoInfo, soundEnabled, hapticEnabled}) {
  const [userLocation, setUserLocation] = useState(null);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [score, setScore] = useState(0);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [isOnLocation, setIsOnLocation] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [latitudeDelta, setLatitudeDelta] = useState(0.04);
  const [mapReady, setMapReady] = useState(false);
  const [inlast, setInlast] = useState(false);
  const {s, topp, botten} = useMatt();
  const kamera = useRef(null);
  const hasCenteredOnUser = useRef(false);

  const {locations} = useLocations();

  const filteredLocations = useMemo(
    () => valjKategorier(locations, selectedCategories),
    [locations, selectedCategories],
  );

  const gpsLocations = filteredLocations.filter(
    loc => loc.latitude !== null && loc.longitude !== null,
  );
  const freeLocations = filteredLocations.filter(
    loc => loc.latitude === null || loc.longitude === null,
  );

  useEffect(() => {
    async function loadStored() {
      const [progressVal, scoreVal] = await Promise.all([
        AsyncStorage.getItem(PROGRESS_KEY),
        AsyncStorage.getItem(SCORE_KEY),
      ]);
      if (progressVal) setCompletedIds(new Set(JSON.parse(progressVal)));
      if (scoreVal) setScore(parseScore(scoreVal));
      setInlast(true);
    }
    loadStored();
  }, []);

  function parseScore(value) {
    const parsed = parseInt(value, 10);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  function sparaKlara(nya) {
    setCompletedIds(nya);
    AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify([...nya]));
  }

  useEffect(() => {
    let watchId = null;

    const startLocation = async () => {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: t(lang, 'gpsPermTitle'),
            message: t(lang, 'gpsPermMessage'),
            buttonNegative: t(lang, 'cancel'),
            buttonPositive: 'OK',
          },
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          return;
        }
        watchId = Geolocation.watchPosition(
          pos => setUserLocation(pos.coords),
          err => console.warn('GPS error:', err.message),
          {enableHighAccuracy: true, distanceFilter: 10, timeout: 15000},
        );
      } catch (err) {
        console.warn('Permission error:', err);
      }
    };

    const timer = setTimeout(startLocation, 800);
    return () => {
      clearTimeout(timer);
      if (watchId !== null) Geolocation.clearWatch(watchId);
    };
  }, [lang]);

  function getMarkerStatus(loc) {
    if (isLocationComplete(loc, completedIds)) return 'completed';
    if (!userLocation) return 'far';
    const dist = getDistance(
      userLocation.latitude,
      userLocation.longitude,
      loc.latitude,
      loc.longitude,
    );
    if (dist <= UNLOCK_RADIUS) return 'bonus';
    if (dist <= NEARBY_RADIUS) return 'nearby';
    return 'far';
  }

  function openLocation(loc, onGps = false) {
    if (isLocationComplete(loc, completedIds)) {
      Alert.alert('', t(lang, 'alreadyAnswered'));
      return;
    }
    setSelectedLocation(loc);
    setIsOnLocation(onGps);
    setModalVisible(true);
  }

  function handleMarkerPress(loc) {
    const status = getMarkerStatus(loc);
    if (status === 'completed') {
      Alert.alert('', t(lang, 'alreadyAnswered'));
      return;
    }
    openLocation(loc, status === 'bonus');
  }

  function handleCompleteQuestion(progressId) {
    sparaKlara(new Set(completedIds).add(progressId));
    const nya = score + (isOnLocation ? POANG_PA_PLATS : POANG);
    setScore(nya);
    AsyncStorage.setItem(SCORE_KEY, String(nya));
    console.log('CITYQUIZ poäng', nya);
  }

  function handleCloseModal() {
    setModalVisible(false);
    setSelectedLocation(null);
    if (alltKlart) {
      playSuccess(soundEnabled, hapticEnabled);
    }
  }

  // Zooma kartan till användarens position första gången GPS-fix tas emot.
  useEffect(() => {
    if (mapReady && userLocation && !hasCenteredOnUser.current) {
      hasCenteredOnUser.current = true;
      const mitt = [userLocation.longitude, userLocation.latitude];
      // Utanför Malmö: visa staden i stället för där man råkar vara
      if (getDistance(mitt[1], mitt[0], MALMO_CENTER[1], MALMO_CENTER[0]) < 15000) {
        kamera.current?.flyTo({center: mitt, zoom: 16.5, duration: 1200});
      }
    }
  }, [mapReady, userLocation]);

  function handleClusterPress(cluster) {
    const lats = cluster.locations.map(l => l.latitude);
    const lngs = cluster.locations.map(l => l.longitude);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const luft = 0.0006; // så att platserna inte hamnar i kanten
    kamera.current?.fitBounds([minLng - luft, minLat - luft, maxLng + luft, maxLat + luft], {
      padding: {top: 160, bottom: 220, left: 60, right: 60},
      duration: 600,
    });
  }

  const antalKlara = filteredLocations.filter(l => isLocationComplete(l, completedIds)).length;
  const allaFragor = filteredLocations.flatMap(l => l.questions.map(q => ({...q, pid: makeProgressId(l.id, q.id)})));
  const alltKlart = allaFragor.length > 0 && allaFragor.every(q => completedIds.has(q.pid));

  if (inlast && alltKlart && !modalVisible) {
    return (
      <Resultat
        rubrik={t(lang, 'allDone')}
        tal={score}
        under={t(lang, 'points')}
        perKategori={raknaPerKategori(allaFragor, q => completedIds.has(q.pid))}
        lang={lang}
        onIgen={() => {
          const egna = new Set(allaFragor.map(q => q.pid));
          sparaKlara(new Set([...completedIds].filter(id => !egna.has(id))));
        }}
        onHem={onGoHome}
      />
    );
  }

  const bar = s(74) + botten; // höjden på raden längst ner
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <Karta
        style={styles.map}
        mapStyle={KARTSTIL}
        logo={false}
        attributionPosition={{top: topp + 12, right: 10}}
        compass={false}
        touchPitch={false}
        onDidFinishLoadingMap={() => {
          console.log('CITYQUIZ karta klar');
          setMapReady(true);
        }}
        onRegionDidChange={e => {
          const b = e.nativeEvent.bounds;
          setLatitudeDelta(b[3] - b[1]);
        }}>
        <Camera ref={kamera} initialViewState={{center: MALMO_CENTER, zoom: 13.2}} />
        {userLocation && (
          <GeoJSONSource
            id="jag"
            data={{
              type: 'Feature',
              properties: {},
              geometry: {type: 'Point', coordinates: [userLocation.longitude, userLocation.latitude]},
            }}>
            <Layer
              id="jag-prick"
              type="circle"
              paint={{
                'circle-radius': 26,
                'circle-color': '#1A73E8',
                'circle-opacity': 0.25,
              }}
            />
            <Layer
              id="jag-mitt"
              type="circle"
              paint={{
                'circle-radius': 9,
                'circle-color': '#1A73E8',
                'circle-stroke-width': 3,
                'circle-stroke-color': '#ffffff',
              }}
            />
          </GeoJSONSource>
        )}
        {(() => {
          const markerSize = getMarkerSize(latitudeDelta);
          if (markerSize === 0) return null;
          const clusters = clusterLocations(gpsLocations, latitudeDelta);
          return clusters.map((cluster, idx) => {
            if (cluster.locations.length > 1) {
              return (
                <ClusterMarker
                  key={`cluster-${idx}`}
                  coordinate={{latitude: cluster.latitude, longitude: cluster.longitude}}
                  count={cluster.locations.length}
                  size={markerSize}
                  onPress={() => handleClusterPress(cluster)}
                />
              );
            }
            const loc = cluster.locations[0];
            return (
              <QuizMarker
                key={loc.id}
                coordinate={{latitude: loc.latitude, longitude: loc.longitude}}
                category={loc.category}
                status={getMarkerStatus(loc)}
                size={markerSize}
                onPress={() => handleMarkerPress(loc)}
              />
            );
          });
        })()}
      </Karta>

      <View style={{position: 'absolute', top: topp + s(6), left: s(14), gap: s(10)}}>
        <RundKnapp ikon={0xe88a} namn={t(lang, 'backToStart')} onPress={onGoHome} />
        <RundKnapp ikon={0xe8fd} namn={t(lang, 'infoTitle')} onPress={onGoInfo} />
      </View>

      <View style={[styles.bar, {height: bar, paddingBottom: botten}]}>
        <Tal tal={score} text={t(lang, 'points')} />
        <Tal tal={`${antalKlara} ${t(lang, 'of')} ${filteredLocations.length}`} text={t(lang, 'placesDone')} />
      </View>

      {freeLocations.map(l => (
        <FreeQuestionsPanel
          key={l.id}
          kvar={l.questions.filter(q => !completedIds.has(makeProgressId(l.id, q.id))).length}
          lang={lang}
          nederkant={bar}
          onPress={() => openLocation(l, false)}
        />
      ))}

      <QuizModal
        visible={modalVisible}
        location={selectedLocation}
        lang={lang}
        completedIds={completedIds}
        isOnLocation={isOnLocation}
        onClose={handleCloseModal}
        onCompleteQuestion={handleCompleteQuestion}
        soundEnabled={soundEnabled}
        hapticEnabled={hapticEnabled}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1},
  map: {flex: 1},
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: FARG.bakgrund,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    elevation: 12,
  },
  tal: {flex: 1, alignItems: 'center'},
});
