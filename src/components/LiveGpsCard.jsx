import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  SAFE_ZONES_META,
  evaluatePatientSafeZones,
  setPatientSafeZone,
  updatePatientLiveLocation
} from '../utils/patientProgress';
import { sound } from '../utils/audio';
import { buildSafeZoneBreachMsg } from '../utils/alerts';
import AlertShareBar from './AlertShareBar';

const DEFAULT_INDIA_CENTER = [28.6139, 77.209];

function formatDistance(meters) {
  if (meters === null || meters === undefined) return '';
  if (meters >= 1000) return `${(meters / 1000).toFixed(2)} km`;
  return `${meters}m`;
}

function createPinIcon(emoji, bgColor) {
  return L.divIcon({
    className: 'smriticare-map-pin',
    html: `<div style="width:34px;height:34px;border-radius:50% 50% 50% 0;background:${bgColor};transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.35);"><span style="transform:rotate(45deg);font-size:16px;line-height:1;">${emoji}</span></div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34]
  });
}

async function reverseGeocodeAddress(lat, lng) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return '';
    const data = await res.json();
    return data?.display_name || '';
  } catch {
    return '';
  }
}

// Reusable Interactive Leaflet OpenStreetMap with 3 Safe Zones: Home, Hospital & Temple
export default function LiveGpsCard({
  patientId,
  location,
  lang = 'en',
  canSetHome = false,
  onLocationUpdated
}) {
  const [selectedZone, setSelectedZone] = useState('home'); // 'home' | 'hospital' | 'temple'
  const [tracking, setTracking] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [addressQuery, setAddressQuery] = useState('');
  const [searchingAddress, setSearchingAddress] = useState(false);
  const [pendingPin, setPendingPin] = useState(null); // { zone, lat, lng }
  const [savingConfirm, setSavingConfirm] = useState(false);

  const watchIdRef = useRef(null);
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef({});
  const circlesRef = useRef({});
  const liveMarkerRef = useRef(null);
  const selectedZoneRef = useRef(selectedZone);

  useEffect(() => {
    selectedZoneRef.current = selectedZone;
  }, [selectedZone]);

  const safeLoc = location || {
    homeLat: null,
    homeLng: null,
    safeRadiusMeters: 500,
    lastLat: null,
    lastLng: null,
    accuracyMeters: null,
    updatedAt: null,
    safeZones: {
      home: { lat: null, lng: null, address: '', radiusMeters: 500 },
      hospital: { lat: null, lng: null, address: '', radiusMeters: 500 },
      temple: { lat: null, lng: null, address: '', radiusMeters: 500 }
    }
  };

  const zonesMap = useMemo(() => (
    safeLoc.safeZones || {
      home: { lat: safeLoc.homeLat, lng: safeLoc.homeLng, address: safeLoc.homeAddress || '', radiusMeters: safeLoc.safeRadiusMeters || 500 },
      hospital: { lat: null, lng: null, address: '', radiusMeters: 500 },
      temple: { lat: null, lng: null, address: '', radiusMeters: 500 }
    }
  ), [safeLoc.safeZones, safeLoc.homeLat, safeLoc.homeLng, safeLoc.homeAddress, safeLoc.safeRadiusMeters]);

  const activeMeta = SAFE_ZONES_META.find((z) => z.key === selectedZone) || SAFE_ZONES_META[0];
  const activeZoneData = zonesMap[selectedZone] || { lat: null, lng: null, address: '', radiusMeters: 500 };
  const activeRadius = activeZoneData.radiusMeters || 500;
  const hasLive = typeof safeLoc.lastLat === 'number' && typeof safeLoc.lastLng === 'number';
  const evaluation = evaluatePatientSafeZones({ ...safeLoc, safeZones: zonesMap });
  const isOutsideAll = evaluation.isOutsideAll;

  const commitZonePin = async (zoneKey, lat, lng, explicitAddress = null) => {
    const meta = SAFE_ZONES_META.find((z) => z.key === zoneKey) || SAFE_ZONES_META[0];
    const zPrev = zonesMap[zoneKey] || { radiusMeters: 500 };
    const resolvedAddress = explicitAddress !== null
      ? explicitAddress
      : await reverseGeocodeAddress(lat, lng);
    setPatientSafeZone(patientId, zoneKey, {
      lat,
      lng,
      address: resolvedAddress || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      radiusMeters: zPrev.radiusMeters || 500
    });
    if (onLocationUpdated) onLocationUpdated();
    sound.playMatchSuccess();
    setStatusMsg(
      lang === 'hi'
        ? `${meta.icon} ${meta.labelHi} लोकेशन सेव हुई!`
        : `${meta.icon} ${meta.labelEn} Safe Zone confirmed & saved!`
    );
    setTimeout(() => setStatusMsg(''), 4000);
  };

  const handleConfirmPendingPin = async () => {
    if (!pendingPin) return;
    setSavingConfirm(true);
    try {
      await commitZonePin(pendingPin.zone, pendingPin.lat, pendingPin.lng);
      setPendingPin(null);
    } finally {
      setSavingConfirm(false);
    }
  };

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const firstSaved = SAFE_ZONES_META
      .map((m) => zonesMap[m.key])
      .find((z) => z && typeof z.lat === 'number' && typeof z.lng === 'number');
    const initialCenter = firstSaved
      ? [firstSaved.lat, firstSaved.lng]
      : hasLive
        ? [safeLoc.lastLat, safeLoc.lastLng]
        : DEFAULT_INDIA_CENTER;

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: firstSaved || hasLive ? 14 : 11,
      scrollWheelZoom: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map);

    if (canSetHome) {
      map.on('click', (evt) => {
        setPendingPin({ zone: selectedZoneRef.current, lat: evt.latlng.lat, lng: evt.latlng.lng });
      });
    }

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersRef.current = {};
      circlesRef.current = {};
      liveMarkerRef.current = null;
    };
  }, [canSetHome]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync all 3 Safe-Zone pins, circles & live patient dot
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    SAFE_ZONES_META.forEach((meta) => {
      const z = zonesMap[meta.key];
      const isPendingThis = pendingPin && pendingPin.zone === meta.key;
      const lat = isPendingThis ? pendingPin.lat : z?.lat;
      const lng = isPendingThis ? pendingPin.lng : z?.lng;
      const radius = z?.radiusMeters || 500;
      const hasCoords = typeof lat === 'number' && typeof lng === 'number';

      if (hasCoords) {
        const latLng = [lat, lng];
        if (!markersRef.current[meta.key]) {
          const marker = L.marker(latLng, {
            draggable: canSetHome,
            icon: createPinIcon(meta.icon, meta.color)
          }).addTo(map);
          if (canSetHome) {
            marker.on('dragend', () => {
              const pos = marker.getLatLng();
              setSelectedZone(meta.key);
              setPendingPin({ zone: meta.key, lat: pos.lat, lng: pos.lng });
            });
          }
          marker.bindTooltip(
            canSetHome ? `${meta.icon} ${meta.labelEn} (drag to adjust)` : `${meta.icon} ${meta.labelEn}`,
            { direction: 'top', offset: [0, -30] }
          );
          markersRef.current[meta.key] = marker;
        } else {
          markersRef.current[meta.key].setLatLng(latLng);
        }

        if (!circlesRef.current[meta.key]) {
          circlesRef.current[meta.key] = L.circle(latLng, {
            radius,
            color: meta.color,
            fillColor: meta.color,
            fillOpacity: 0.12,
            weight: 2.2
          }).addTo(map);
        } else {
          circlesRef.current[meta.key].setLatLng(latLng);
          circlesRef.current[meta.key].setRadius(radius);
        }
      }
    });

    if (hasLive) {
      const liveLatLng = [safeLoc.lastLat, safeLoc.lastLng];
      if (!liveMarkerRef.current) {
        liveMarkerRef.current = L.circleMarker(liveLatLng, {
          radius: 9,
          color: '#ffffff',
          weight: 3,
          fillColor: isOutsideAll ? '#DC2626' : '#16A34A',
          fillOpacity: 1
        })
          .bindTooltip(lang === 'hi' ? 'रोगी की लाइव स्थिति' : 'Patient Live Position', { direction: 'top' })
          .addTo(map);
      } else {
        liveMarkerRef.current.setLatLng(liveLatLng);
        liveMarkerRef.current.setStyle({ fillColor: isOutsideAll ? '#DC2626' : '#16A34A' });
      }
    }
  }, [zonesMap, pendingPin, hasLive, safeLoc.lastLat, safeLoc.lastLng, isOutsideAll, canSetHome, lang]);

  const handleSelectZoneTab = (zoneKey) => {
    sound.playCardFlip();
    setSelectedZone(zoneKey);
    setPendingPin(null);
    const z = zonesMap[zoneKey];
    if (mapInstanceRef.current && z && typeof z.lat === 'number' && typeof z.lng === 'number') {
      mapInstanceRef.current.setView([z.lat, z.lng], 15, { animate: true });
    }
  };

  const handleSetCurrentForZone = () => {
    setGpsError('');
    setStatusMsg('');
    if (!navigator.geolocation) {
      setGpsError(lang === 'hi' ? 'यह ब्राउज़र GPS सपोर्ट नहीं करता।' : 'Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        updatePatientLiveLocation(patientId, { lat: latitude, lng: longitude, accuracyMeters: accuracy });
        await commitZonePin(selectedZone, latitude, longitude);
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView([latitude, longitude], 16);
        }
      },
      (err) => {
        sound.playGentleMiss();
        setGpsError(err.message || (lang === 'hi' ? 'लोकेशन अनुमति अस्वीकार की गई।' : 'Location permission denied.'));
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleRadiusChange = (newRadius) => {
    setPatientSafeZone(patientId, selectedZone, {
      lat: activeZoneData.lat,
      lng: activeZoneData.lng,
      radiusMeters: Number(newRadius)
    });
    if (onLocationUpdated) onLocationUpdated();
    if (mapInstanceRef.current && circlesRef.current[selectedZone]) {
      mapInstanceRef.current.fitBounds(circlesRef.current[selectedZone].getBounds(), { padding: [20, 20] });
    }
  };

  const handleSearchAddress = async (e) => {
    e.preventDefault();
    const q = addressQuery.trim();
    if (!q) return;
    setGpsError('');
    setStatusMsg('');
    setSearchingAddress(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('search_failed');
      const results = await res.json();
      if (!Array.isArray(results) || results.length === 0) {
        sound.playGentleMiss();
        setGpsError(lang === 'hi' ? 'पता नहीं मिला। नक्शे पर क्लिक/ड्रैग करके पिन रखें।' : 'Area not found. Click or drag the pin directly on the map!');
        return;
      }
      const match = results[0];
      const latNum = parseFloat(match.lat);
      const lngNum = parseFloat(match.lon);
      setPendingPin({ zone: selectedZone, lat: latNum, lng: lngNum });
      setAddressQuery('');
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setView([latNum, lngNum], 16);
      }
    } catch {
      sound.playGentleMiss();
      setGpsError(lang === 'hi' ? 'पता खोजने में समस्या आई।' : 'Address lookup unavailable. Click/drag directly on the map.');
    } finally {
      setSearchingAddress(false);
    }
  };

  const handleToggleTracking = () => {
    setGpsError('');
    setStatusMsg('');
    if (tracking) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setTracking(false);
      return;
    }
    if (!navigator.geolocation) {
      setGpsError(lang === 'hi' ? 'यह ब्राउज़र GPS सपोर्ट नहीं करता।' : 'Geolocation is not supported in this browser.');
      return;
    }
    setTracking(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        updatePatientLiveLocation(patientId, { lat: latitude, lng: longitude, accuracyMeters: accuracy });
        if (onLocationUpdated) onLocationUpdated();
      },
      (err) => {
        setGpsError(err.message || (lang === 'hi' ? 'GPS सिग्नल नहीं मिला।' : 'Unable to read GPS signal.'));
        setTracking(false);
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );
  };

  const dirLat = safeLoc.lastLat ?? activeZoneData.lat;
  const dirLng = safeLoc.lastLng ?? activeZoneData.lng;
  const googleMapsDirUrl = typeof dirLat === 'number' && typeof dirLng === 'number'
    ? `https://www.google.com/maps/dir/?api=1&destination=${dirLat},${dirLng}`
    : null;

  return (
    <div style={{
      backgroundColor: 'white',
      borderRadius: '24px',
      padding: '24px',
      boxShadow: 'var(--shadow-sm)',
      border: isOutsideAll ? '2.5px solid #DC2626' : '1.5px solid #BAE6FD',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <h3 style={{ margin: 0, fontSize: 'calc(19px * var(--font-scale))', color: 'var(--primary-purple)', fontWeight: '800' }}>
          📡 {lang === 'hi' ? 'लाइव GPS व 3 सुरक्षित स्थान (घर, अस्पताल, मंदिर)' : 'Live GPS & Safe Zones (Home, Hospital, Temple)'}
        </h3>
        <span className="tag-badge" style={{
          backgroundColor: isOutsideAll ? '#FEE2E2' : evaluation.insideZone ? '#DCFCE7' : '#F1F5F9',
          color: isOutsideAll ? '#B91C1C' : evaluation.insideZone ? '#166534' : '#475569'
        }}>
          {isOutsideAll
            ? (lang === 'hi'
                ? `⚠️ सभी सुरक्षित क्षेत्रों से बाहर (${formatDistance(evaluation.nearestZone?.distance)})`
                : `⚠️ Outside All Zones (${formatDistance(evaluation.nearestZone?.distance)} from ${evaluation.nearestZone?.labelEn})`)
            : evaluation.insideZone
              ? (lang === 'hi'
                  ? `✅ ${evaluation.insideZone.icon} ${evaluation.insideZone.labelHi} के अंदर (${formatDistance(evaluation.insideZone.distance)})`
                  : `✅ Inside ${evaluation.insideZone.icon} ${evaluation.insideZone.labelEn} (${formatDistance(evaluation.insideZone.distance)})`)
              : (lang === 'hi' ? 'लाइव GPS प्रतीक्षित' : 'Waiting for Live GPS')}
        </span>
      </div>

      {/* 3 Safe Zone Selector Tabs: Home | Hospital | Temple */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {SAFE_ZONES_META.map((meta) => {
          const isSelected = selectedZone === meta.key;
          const z = zonesMap[meta.key];
          const saved = z && typeof z.lat === 'number' && typeof z.lng === 'number';
          return (
            <button
              key={meta.key}
              type="button"
              onClick={() => handleSelectZoneTab(meta.key)}
              style={{
                padding: '7px 14px',
                borderRadius: '999px',
                border: `2px solid ${meta.color}`,
                backgroundColor: isSelected ? meta.color : 'white',
                color: isSelected ? 'white' : meta.color,
                fontWeight: '800',
                fontSize: 'calc(13px * var(--font-scale))',
                cursor: 'pointer'
              }}
            >
              {meta.icon} {lang === 'hi' ? meta.labelHi : meta.labelEn} {saved ? '✓' : ''}
            </button>
          );
        })}
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
        <button
          type="button"
          onClick={handleToggleTracking}
          style={{
            padding: '8px 14px',
            borderRadius: '10px',
            border: 'none',
            backgroundColor: tracking ? '#DC2626' : '#0288D1',
            color: 'white',
            fontWeight: '700',
            fontSize: 'calc(13px * var(--font-scale))',
            cursor: 'pointer'
          }}
        >
          {tracking ? (lang === 'hi' ? '⏹ ट्रैकिंग रोकें' : '⏹ Stop Live GPS') : (lang === 'hi' ? '📡 लाइव GPS शुरू करें' : '📡 Start Live GPS')}
        </button>

        {canSetHome && (
          <>
            <button
              type="button"
              onClick={handleSetCurrentForZone}
              style={{
                padding: '8px 14px',
                borderRadius: '10px',
                border: `1.5px solid ${activeMeta.color}`,
                backgroundColor: '#F8FAFC',
                color: activeMeta.color,
                fontWeight: '700',
                fontSize: 'calc(13px * var(--font-scale))',
                cursor: 'pointer'
              }}
            >
              {activeMeta.icon} {lang === 'hi' ? `वर्तमान स्थान = ${activeMeta.labelHi}` : `Set Current as ${activeMeta.labelEn}`}
            </button>

            <select
              value={activeRadius}
              onChange={(e) => handleRadiusChange(e.target.value)}
              style={{ padding: '8px 10px', borderRadius: '10px', border: '1.5px solid #CBD5E1', fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700' }}
            >
              <option value={200}>Radius: 200m</option>
              <option value={500}>Radius: 500m</option>
              <option value={1000}>Radius: 1 km</option>
              <option value={2000}>Radius: 2 km</option>
              <option value={5000}>Radius: 5 km</option>
              <option value={10000}>Radius: 10 km</option>
            </select>
          </>
        )}
      </div>

      {canSetHome && (
        <form onSubmit={handleSearchAddress} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            value={addressQuery}
            onChange={(e) => setAddressQuery(e.target.value)}
            placeholder={lang === 'hi'
              ? `${activeMeta.labelHi} का पता खोजें (या नक्शे पर क्लिक/ड्रैग करें)`
              : `Search ${activeMeta.labelEn} address (or click/drag pin on map)`}
            style={{ flex: '1 1 240px', padding: '9px 12px', borderRadius: '10px', border: '1.5px solid #7DD3FC', fontSize: 'calc(13px * var(--font-scale))' }}
          />
          <button
            type="submit"
            disabled={searchingAddress}
            style={{ padding: '9px 14px', borderRadius: '10px', border: 'none', backgroundColor: activeMeta.color, color: 'white', fontWeight: '700', fontSize: 'calc(13px * var(--font-scale))', cursor: searchingAddress ? 'wait' : 'pointer' }}
          >
            {searchingAddress ? (lang === 'hi' ? 'खोज रहे हैं...' : 'Searching...') : (lang === 'hi' ? '🔍 खोजें' : '🔍 Find Area')}
          </button>
        </form>
      )}

      {!canSetHome && (
        <div style={{ fontSize: 'calc(12px * var(--font-scale))', color: 'var(--text-muted)' }}>
          🩺 {lang === 'hi' ? 'घर, अस्पताल व मंदिर के सुरक्षित घेरे डॉक्टर द्वारा सेट किए जाते हैं।' : 'Home, Hospital & Temple Safe Zones are set by the Consulting Doctor.'}
        </div>
      )}

      {statusMsg && <div style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', color: 'var(--success-green)' }}>✅ {statusMsg}</div>}
      {gpsError && <div style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', color: '#B91C1C' }}>⚠️ {gpsError}</div>}

      {/* Interactive Leaflet Map */}
      <div
        ref={mapContainerRef}
        style={{
          width: '100%',
          height: '290px',
          borderRadius: '16px',
          overflow: 'hidden',
          border: pendingPin ? '3px solid #E89C19' : '2px solid #CBD5E1',
          zIndex: 1
        }}
      />

      {/* Explicit Confirm Pin Bar */}
      {canSetHome && pendingPin && (
        <div style={{
          backgroundColor: '#FFFBEB',
          border: '2px solid #E89C19',
          borderRadius: '14px',
          padding: '12px 16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px'
        }}>
          <div style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '700', color: '#92400E' }}>
            📌 {lang === 'hi'
              ? `${activeMeta.icon} ${activeMeta.labelHi} का पिन चुना गया — सेव करने के लिए पुष्टि करें।`
              : `${activeMeta.icon} ${activeMeta.labelEn} pin placed — confirm to save.`}
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setPendingPin(null)}
              style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', backgroundColor: 'white', fontWeight: '700', fontSize: 'calc(12px * var(--font-scale))', cursor: 'pointer' }}
            >
              {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
            </button>
            <button
              type="button"
              disabled={savingConfirm}
              onClick={handleConfirmPendingPin}
              style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', backgroundColor: '#16A34A', color: 'white', fontWeight: '800', fontSize: 'calc(13px * var(--font-scale))', cursor: savingConfirm ? 'wait' : 'pointer' }}
            >
              {savingConfirm
                ? (lang === 'hi' ? 'सेव हो रहा है...' : 'Saving...')
                : (lang === 'hi' ? `✅ ${activeMeta.labelHi} लोकेशन की पुष्टि करें` : `✅ Confirm ${activeMeta.labelEn} Location`)}
            </button>
          </div>
        </div>
      )}

      {/* Instant Safe-Zone Breach Alert Bar (WhatsApp / SMS) */}
      {isOutsideAll && (
        <div style={{
          backgroundColor: '#FEF2F2',
          border: '2px solid #DC2626',
          borderRadius: '14px',
          padding: '12px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}>
          <div style={{ fontSize: 'calc(13px * var(--font-scale))', fontWeight: '800', color: '#991B1B' }}>
            🚨 {lang === 'hi'
              ? 'रोगी सुरक्षित क्षेत्रों से बाहर हैं — तुरंत परिवार को अलर्ट भेजें:'
              : 'Patient is outside all safe zones — send an instant alert:'}
          </div>
          <AlertShareBar
            message={buildSafeZoneBreachMsg({
              patientName: patientId,
              distanceLabel: evaluation.nearestDistanceMeters ? formatDistance(evaluation.nearestDistanceMeters) : '',
              mapsUrl: hasLive ? `https://maps.google.com/?q=${safeLoc.lastLat},${safeLoc.lastLng}` : '',
              lang
            })}
            lang={lang}
            compact
          />
        </div>
      )}

      {/* Saved 3 Zones Summary Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px', fontSize: 'calc(12px * var(--font-scale))' }}>
        {SAFE_ZONES_META.map((meta) => {
          const z = zonesMap[meta.key];
          const saved = z && typeof z.lat === 'number' && typeof z.lng === 'number';
          return (
            <div key={meta.key} style={{ backgroundColor: '#F8FAFC', borderRadius: '10px', padding: '8px 10px', border: `1px solid ${saved ? meta.color : '#E2E8F0'}` }}>
              <strong style={{ color: meta.color }}>{meta.icon} {lang === 'hi' ? meta.labelHi : meta.labelEn}</strong>
              <div style={{ color: '#475569', marginTop: '2px' }}>
                {saved
                  ? `${formatDistance(z.radiusMeters || 500)} • ${(z.address || '').split(',').slice(0, 2).join(', ') || 'Pinned'}`
                  : (lang === 'hi' ? 'अभी सेट नहीं' : 'Not set yet')}
              </div>
            </div>
          );
        })}
      </div>

      {googleMapsDirUrl && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <a
            href={googleMapsDirUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              backgroundColor: 'var(--accent-gold)',
              color: '#170E2E',
              fontWeight: '800',
              fontSize: 'calc(12px * var(--font-scale))',
              textDecoration: 'none'
            }}
          >
            🧭 {lang === 'hi' ? 'Google Maps रास्ता खोलें' : 'Directions in Google Maps'}
          </a>
        </div>
      )}
    </div>
  );
}
