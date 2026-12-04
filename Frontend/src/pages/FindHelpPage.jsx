import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { SafeScreen } from '../components/SafeScreen.jsx';
import { Icon } from '../components/Icon.jsx';
import { LS_KEYS, readLS } from '../services/storage.js';
import { getSampleServiceCopy, getServiceCategoryOptions } from '../services/services.js';

const ADDIS_CENTRE = [9.02, 38.75];

function popupNode(service) {
  const wrapper = document.createElement('div');
  const name = document.createElement('strong');
  name.textContent = service.name;
  const meta = document.createElement('div');
  meta.className = 'map-popup-meta';
  meta.textContent = service.categoryLabel + ' · ' + service.area + ' · sample';
  wrapper.appendChild(name);
  wrapper.appendChild(meta);
  return wrapper;
}

export function FindHelpPage({ go, onExit }) {
  const { t, language } = useLanguage();
  const online = useOnlineStatus();
  const [category, setCategory] = useState('all');
  const [view, setView] = useState(() =>
    typeof navigator !== 'undefined' && navigator.onLine !== false ? 'map' : 'list'
  );
  const [locationStatus, setLocationStatus] = useState('');
  const [userLocation, setUserLocation] = useState(null);
  const [mapError, setMapError] = useState(false);
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);

  const availability = readLS(LS_KEYS.availability, {});
  const services = getSampleServiceCopy(t).map((service) => ({
    ...service,
    available:
      service.name in availability ? Boolean(availability[service.name]) : service.available,
  }));
  const categories = getServiceCategoryOptions(t);
  const filtered = services.filter((service) => category === 'all' || service.category === category);

  useEffect(() => {
    if (view !== 'map' || !online || !mapRef.current) return undefined;
    const map = L.map(mapRef.current, {
      center: ADDIS_CENTRE,
      zoom: 12,
      scrollWheelZoom: true,
    });
    const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    });
    tiles.on('tileerror', () => setMapError(true));
    tiles.addTo(map);
    mapInstanceRef.current = map;
    if (userLocation) map.setView([userLocation.lat, userLocation.lon], 14);
    const resize = window.setTimeout(() => map.invalidateSize(), 50);
    return () => {
      window.clearTimeout(resize);
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [online, view]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = filtered
      .filter((service) => Array.isArray(service.coords))
      .map((service) => {
        const marker = L.circleMarker(service.coords, {
          radius: 8,
          color: '#B83B74',
          weight: 2,
          fillColor: '#E4688F',
          fillOpacity: 0.92,
        });
        marker.bindPopup(popupNode(service));
        marker.addTo(map);
        return marker;
      });
    if (userLocation) {
      const marker = L.circleMarker([userLocation.lat, userLocation.lon], {
        radius: 9,
        color: '#1F6F4A',
        weight: 2,
        fillColor: '#8CC7A8',
        fillOpacity: 0.95,
      });
      marker.bindPopup(t('common.you'));
      marker.addTo(map);
      markersRef.current.push(marker);
    }
  }, [filtered, t, userLocation]);

  const useLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus(t('find.locationError'));
      return;
    }
    setLocationStatus(t('find.locating'));
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const next = {
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        };
        setUserLocation(next);
        setLocationStatus(t('find.locationFound'));
        mapInstanceRef.current?.setView([next.lat, next.lon], 14);
      },
      (error) => {
        setLocationStatus(
          error?.code === 1 ? t('find.locationDenied') : t('find.locationError')
        );
      },
      { timeout: 7000, maximumAge: 0 }
    );
  };

  const selectedLabel = categories.find((item) => item.code === category)?.label || '';

  return (
    <SafeScreen title={t('find.title')} subtitle={t('find.intro')} onBack={() => go('safe')} onExit={onExit}>
      <fieldset className="filter-group">
        <legend>{t('find.filter')}</legend>
        <div className="filter-chips">
          {categories.map((item) => (
            <button
              key={item.code}
              type="button"
              className={'chip' + (category === item.code ? ' on' : '')}
              aria-pressed={category === item.code}
              onClick={() => setCategory(item.code)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="view-toggle" role="group" aria-label={t('find.title')}>
        <button
          type="button"
          className={'view-btn' + (view === 'map' ? ' on' : '')}
          aria-pressed={view === 'map'}
          onClick={() => setView('map')}
        >
          <Icon name="map" size={18} />
          {t('find.mapView')}
        </button>
        <button
          type="button"
          className={'view-btn' + (view === 'list' ? ' on' : '')}
          aria-pressed={view === 'list'}
          onClick={() => setView('list')}
        >
          <Icon name="list" size={18} />
          {t('find.listView')}
        </button>
      </div>

      {view === 'map' ? (
        !online ? (
          <div className="map-offline" role="status">
            <Icon name="wifi-off" size={26} />
            <p>{t('find.offline')}</p>
            <button type="button" className="p-btn alt" onClick={() => setView('list')}>
              {t('find.listView')}
            </button>
          </div>
        ) : (
          <>
            <div
              className="map-wrap"
              ref={mapRef}
              role="region"
              aria-label={t('a11y.map')}
            />
            <div className="p-row map-actions">
              <button type="button" className="p-btn alt" onClick={useLocation}>
                <Icon name="pin" size={18} />
                {locationStatus === t('find.locating') ? t('find.locating') : t('find.useLocation')}
              </button>
            </div>
            {locationStatus ? (
              <p className="p-note small" role="status">{locationStatus}</p>
            ) : null}
            {mapError ? <p className="inline-alert error" role="alert">{t('find.mapLoadError')}</p> : null}
            <p className="p-note small">{t('find.mapNote')}</p>
          </>
        )
      ) : (
        <div className="p-row map-actions">
          <button type="button" className="p-btn alt" onClick={useLocation}>
            <Icon name="pin" size={18} />
            {t('find.useLocation')}
          </button>
        </div>
      )}

      {view === 'list' && locationStatus ? (
        <p className="p-note small" role="status">{locationStatus}</p>
      ) : null}

      <section aria-labelledby="service-list-title">
        <h2 id="service-list-title" className="section-title">
          {selectedLabel} <span className="count">{filtered.length}</span>
        </h2>
        {!filtered.length ? <p className="p-note">{t('find.noResults')}</p> : null}
        <div className="item-list">
          {filtered.map((service) => (
            <article className="item service-item" key={service.id}>
              <div className="item-head">
                <b>{service.name}</b>
                <span className={'pill' + (service.available ? '' : ' no')}>
                  {service.available ? t('find.open') : t('find.full')}
                </span>
              </div>
              <small>
                {service.categoryLabel} · {service.area}
              </small>
              <div className="item-tags">
                <span className="tag">{t('find.sampleNote')}</span>
                <span className="tag">{t('find.availabilitySample')}</span>
              </div>
              <small>{t('find.contactUnverified')}</small>
            </article>
          ))}
        </div>
      </section>

      <p className="p-note">{t('find.demoNote')}</p>
    </SafeScreen>
  );
}
