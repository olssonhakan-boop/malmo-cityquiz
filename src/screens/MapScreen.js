import React, {useState, useEffect, useCallback, useMemo, useRef} from 'react';
import {
  View,
  Text,
  Alert,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
  PermissionsAndroid,
  Animated,
} from 'react-native';

const STATUS_BAR_H = StatusBar.currentHeight ?? 24;
import Geolocation from '@react-native-community/geolocation';
import {Map as Karta, Camera, GeoJSONSource, Layer} from '@maplibre/maplibre-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {getDistance, UNLOCK_RADIUS, NEARBY_RADIUS} from '../utils/geo';
import {t} from '../utils/i18n';
import {useLocations, isLocationComplete} from '../hooks/useLocations';
import {valjKategorier} from '../utils/innehall';
import QuizModal from '../components/QuizModal';
import FreeQuestionsPanel from '../components/FreeQuestionsPanel';
import QuizMarker from '../components/QuizMarker';
import ClusterMarker from '../components/ClusterMarker';

const MALMO_CENTER = [13.0, 55.6045]; // longitud, latitud
const KARTSTIL = 'https://tiles.openfreemap.org/styles/liberty'; // fri karta, behöver ingen nyckel
const PROGRESS_KEY = 'malmo_progress';
const SCORE_KEY = 'malmo_score';
const BASE_POINTS = 10;
const GPS_MULTIPLIER = 3;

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

export default function MapScreen({lang, selectedCategories, onGoHome, onGoInfo, soundEnabled}) {
  const [userLocation, setUserLocation] = useState(null);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [score, setScore] = useState(0);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [isOnLocation, setIsOnLocation] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [latitudeDelta, setLatitudeDelta] = useState(0.04);
  const [mapReady, setMapReady] = useState(false);
  const [toast, setToast] = useState({visible: false, message: '', points: 0});
  const kamera = useRef(null);
  const hasCenteredOnUser = useRef(false);
  const lastEarned = useRef(0);
  const showToastOnClose = useRef(false);
  const toastAnim = useRef(new Animated.Value(0)).current;
  const toastShowTimer = useRef(null);
  const toastHideTimer = useRef(null);

  useEffect(() => {
    return () => {
      if (toastShowTimer.current) { clearTimeout(toastShowTimer.current); }
      if (toastHideTimer.current) { clearTimeout(toastHideTimer.current); }
    };
  }, []);

  const {locations, loading, error, reload} = useLocations();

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
    }
    loadStored();
  }, []);

  function parseScore(value) {
    const parsed = parseInt(value, 10);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  const saveProgress = useCallback(newSet => {
    AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify([...newSet]));
  }, []);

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
    setCompletedIds(prev => {
      const newSet = new Set(prev);
      newSet.add(progressId);
      saveProgress(newSet);
      return newSet;
    });

    const earned = isOnLocation ? BASE_POINTS * GPS_MULTIPLIER : BASE_POINTS;
    lastEarned.current = earned;
    showToastOnClose.current = true;
    setScore(prev => {
      const newScore = prev + earned;
      AsyncStorage.setItem(SCORE_KEY, String(newScore));
      console.log('CITYQUIZ poäng', newScore);
      return newScore;
    });
  }

  function showToast(earned) {
    const message = earned === BASE_POINTS * GPS_MULTIPLIER
      ? `+${earned} ${t(lang, 'pointsEarned')} — ${t(lang, 'gpsBonus')}`
      : `+${earned} ${t(lang, 'pointsEarned')}`;
    setToast({visible: true, message, points: earned});
    Animated.timing(toastAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
    if (toastHideTimer.current) { clearTimeout(toastHideTimer.current); }
    toastHideTimer.current = setTimeout(() => {
      Animated.timing(toastAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => setToast({visible: false, message: '', points: 0}));
    }, 2500);
  }

  function handleCloseModal() {
    setModalVisible(false);
    setSelectedLocation(null);
    if (showToastOnClose.current && lastEarned.current > 0) {
      if (toastShowTimer.current) { clearTimeout(toastShowTimer.current); }
      toastShowTimer.current = setTimeout(() => {
        showToast(lastEarned.current);
        lastEarned.current = 0;
        showToastOnClose.current = false;
      }, 350);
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

  const completedLocations = filteredLocations.filter(loc =>
    isLocationComplete(loc, completedIds),
  ).length;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#003366" />
        <Text style={styles.loadingText}>{t(lang, 'loading')}</Text>
      </View>
    );
  }

  if (error && locations.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{t(lang, 'errorFetch')}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={reload}>
          <Text style={styles.retryText}>{t(lang, 'retry')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Karta
        style={styles.map}
        mapStyle={KARTSTIL}
        logo={false}
        attributionPosition={{top: STATUS_BAR_H + 12, right: 10}}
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

      {/* Top bar — runda 3D-knappar uppe till vänster */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconBtn} onPress={onGoHome} activeOpacity={0.8}>
          <View style={styles.iconBtnHighlight} />
          <Text style={styles.iconBtnIcon}>{String.fromCodePoint(0xe88a)}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.iconBtn} onPress={onGoInfo} activeOpacity={0.8}>
          <View style={styles.iconBtnHighlight} />
          <Text style={styles.iconBtnIcon}>{String.fromCodePoint(0xe88e)}</Text>
        </TouchableOpacity>
      </View>

      {/* Bottom bar med statistik */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomStat}>
          <Text style={styles.bottomNum}>{score}</Text>
          <Text style={styles.bottomLabel}>{t(lang, 'score')}</Text>
        </View>
        <View style={styles.bottomDivider} />
        <View style={styles.bottomStat}>
          <Text style={styles.bottomNum}>{completedLocations}</Text>
          <Text style={styles.bottomLabel}>{t(lang, 'completed')}</Text>
        </View>
        <View style={styles.bottomDivider} />
        <View style={styles.bottomStat}>
          <Text style={styles.bottomNum}>{filteredLocations.length - completedLocations}</Text>
          <Text style={styles.bottomLabel}>{t(lang, 'remaining')}</Text>
        </View>
      </View>

      {freeLocations.length > 0 && (
        <FreeQuestionsPanel
          locations={freeLocations}
          lang={lang}
          completedIds={completedIds}
          onSelect={loc => openLocation(loc, false)}
        />
      )}

      <QuizModal
        visible={modalVisible}
        location={selectedLocation}
        lang={lang}
        completedIds={completedIds}
        isOnLocation={isOnLocation}
        onClose={handleCloseModal}
        onCompleteQuestion={handleCompleteQuestion}
        soundEnabled={soundEnabled}
      />

      {toast.visible && (
        <Animated.View
          style={[
            styles.toast,
            toast.points === BASE_POINTS * GPS_MULTIPLIER ? styles.toastGps : null,
            {
              opacity: toastAnim,
              transform: [{
                translateY: toastAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-24, 0],
                }),
              }],
            },
          ]}>
          <Text style={styles.toastText}>{toast.message}</Text>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

const CARD_BG = 'rgba(44,30,15,0.88)';
const GOLD    = '#C8A840';

const styles = StyleSheet.create({
  container: {flex: 1},
  map: {flex: 1},
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#f8f9fa',
  },
  loadingText: {marginTop: 12, fontSize: 16, color: '#2C1E0F'},
  errorText: {fontSize: 16, color: '#e74c3c', textAlign: 'center', marginBottom: 16},
  retryBtn: {
    backgroundColor: CARD_BG,
    borderRadius: 10,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  retryText: {color: '#fff', fontWeight: '700'},

  topBar: {
    position: 'absolute',
    top: STATUS_BAR_H + 8,
    left: 12,
    flexDirection: 'row',
    gap: 10,
  },
  iconBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    overflow: 'hidden',
    // 3D-rim: ljus kant topp, mörk kant botten
    borderWidth: 2,
    borderTopColor: '#F0D870',
    borderLeftColor: '#E8C850',
    borderRightColor: '#9A7A10',
    borderBottomColor: '#7A5A00',
  },
  iconBtnHighlight: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: '45%',
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderRadius: 26,
  },
  iconBtnIcon: {
    fontFamily: 'MaterialSymbolsOutlined',
    fontSize: 24,
    color: '#2C1E0F',
  },

  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: CARD_BG,
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 20,
    paddingBottom: 28,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    elevation: 12,
  },
  bottomStat: {flex: 1, alignItems: 'center'},
  bottomNum: {fontSize: 36, fontWeight: '900', color: GOLD, letterSpacing: -0.5},
  bottomLabel: {fontSize: 14, color: 'rgba(255,255,255,0.6)', marginTop: 2, fontWeight: '500'},
  bottomDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.15)',
    marginVertical: 4,
  },

  toast: {
    position: 'absolute',
    top: STATUS_BAR_H + 50,
    left: 24,
    right: 24,
    backgroundColor: CARD_BG,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.2)',
    elevation: 10,
    zIndex: 999,
  },
  toastGps: {
    borderColor: GOLD,
    backgroundColor: 'rgba(44,30,15,0.95)',
  },
  toastText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
});
