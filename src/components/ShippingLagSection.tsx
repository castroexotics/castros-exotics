import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Flame,
  LocateFixed,
  MapPin,
  PackageCheck,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  Thermometer,
  Truck,
  Video,
} from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';
import { EditableText } from './EditableHelpers';

const CARD_META = [
  { icon: PackageCheck, color: 'var(--crimson-bright)', tone: 'crimson' },
  { icon: Calendar, color: 'var(--crimson-bright)', tone: 'crimson' },
  { icon: Video, color: '#34d399', tone: 'emerald' },
  { icon: ShieldAlert, color: 'var(--gold)', tone: 'gold' },
];

const WEEK_DAYS = [
  { short: 'L', state: 'ship' as const },
  { short: 'M', state: 'ship' as const },
  { short: 'M', state: 'transit' as const },
  { short: 'G', state: 'transit' as const },
  { short: 'V', state: 'idle' as const },
  { short: 'S', state: 'stop' as const },
  { short: 'D', state: 'stop' as const },
];

const SLIDER_MIN = 0;
const SLIDER_MAX = 35;

// Castro's Exotics — Rimini, Italia (generic city coordinates)
const ORIGIN_COORDS = {
  lat: 44.0678,
  lon: 12.5695,
  city: 'Rimini',
};

interface DailyForecastPoint {
  dateIso: string;
  min: number;
  max: number;
}

interface LocationWeatherBundle {
  currentTemp: number;
  city: string;
  source: 'ip' | 'gps' | 'city' | 'origin';
  updatedAt: string;
  daily: DailyForecastPoint[]; // Today + next 3 days (4 points)
}

export function getNextShippingWindowLabel(): string {
  const now = new Date();
  const day = now.getDay(); // 0=Sun, 1=Mon, 2=Tue...
  let addDays = 1;
  if (day === 1) addDays = 1; // Tue
  else if (day === 2) addDays = 6; // next Mon
  else if (day === 0) addDays = 1; // Mon
  else addDays = (8 - day) % 7; // next Mon
  const next = new Date(now);
  next.setDate(now.getDate() + addDays);
  const formatted = next.toLocaleDateString('it-IT', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function clampSlider(val: number): number {
  return Math.max(SLIDER_MIN, Math.min(SLIDER_MAX, Math.round(val)));
}

function formatDayShort(dateIso: string, idx: number): { label: string; sub: string; isShipDay: boolean } {
  const d = new Date(`${dateIso}T12:00:00`);
  const dow = d.getDay(); // 1=Mon, 2=Tue
  const weekday = d.toLocaleDateString('it-IT', { weekday: 'short' }).replace('.', '');
  const dayNum = d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' });
  const dayOnly = d.toLocaleDateString('it-IT', { day: 'numeric' });
  const capWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return {
    label: idx === 0 ? 'Oggi' : idx === 1 ? 'Domani' : `${capWeekday} ${dayOnly}`,
    sub: `${capWeekday} ${dayNum}`,
    isShipDay: dow === 1 || dow === 2,
  };
}

async function fetchOpenMeteoBundle(
  lat: number,
  lon: number,
  city: string,
  source: LocationWeatherBundle['source'],
  signal?: AbortSignal,
): Promise<LocationWeatherBundle> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(
    lon,
  )}&current=temperature_2m&daily=temperature_2m_max,temperature_2m_min&forecast_days=4&timezone=auto`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('Open-Meteo non disponibile');
  const data = (await res.json()) as {
    current?: { temperature_2m?: number };
    daily?: { time?: string[]; temperature_2m_min?: number[]; temperature_2m_max?: number[] };
  };
  const currentTemp = data.current?.temperature_2m;
  if (typeof currentTemp !== 'number' || Number.isNaN(currentTemp)) {
    throw new Error('Temperatura non trovata');
  }

  const times = data.daily?.time ?? [];
  const mins = data.daily?.temperature_2m_min ?? [];
  const maxs = data.daily?.temperature_2m_max ?? [];
  const daily: DailyForecastPoint[] = times.slice(0, 4).map((dateIso, i) => ({
    dateIso,
    min: Math.round(mins[i] ?? currentTemp),
    max: Math.round(maxs[i] ?? currentTemp),
  }));

  return {
    currentTemp: Math.round(currentTemp),
    city,
    source,
    updatedAt: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
    daily,
  };
}

async function detectApproxLocationByIp(signal?: AbortSignal): Promise<{ lat: number; lon: number; city: string }> {
  try {
    const res = await fetch('https://get.geojs.io/v1/ip/geo.json', { signal });
    if (res.ok) {
      const data = (await res.json()) as {
        latitude?: string;
        longitude?: string;
        city?: string;
        region?: string;
        country?: string;
      };
      const lat = Number(data.latitude);
      const lon = Number(data.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        const city = data.city || data.region || data.country || 'Tua zona';
        return { lat, lon, city };
      }
    }
  } catch {
    if (signal?.aborted) throw new Error('aborted');
  }

  const res2 = await fetch('https://ipwho.is/', { signal });
  if (!res2.ok) throw new Error('Geolocalizzazione IP non disponibile');
  const data2 = (await res2.json()) as {
    success?: boolean;
    latitude?: number;
    longitude?: number;
    city?: string;
    region?: string;
  };
  if (data2.success === false || typeof data2.latitude !== 'number' || typeof data2.longitude !== 'number') {
    throw new Error('Coordinate non disponibili');
  }
  return {
    lat: data2.latitude,
    lon: data2.longitude,
    city: data2.city || data2.region || 'Tua zona',
  };
}

export const ShippingLagSection: React.FC = () => {
  const { content } = useSiteContent();
  const { brand, shippingSection } = content;

  const [simulatedTemp, setSimulatedTemp] = useState<number>(22);
  const [originWeather, setOriginWeather] = useState<LocationWeatherBundle | null>(null);
  const [destWeather, setDestWeather] = useState<LocationWeatherBundle | null>(null);
  const [selectedDayIdx, setSelectedDayIdx] = useState<number | null>(null); // null = live current
  const [isManualOverride, setIsManualOverride] = useState<boolean>(false);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(true);
  const [weatherStatusNote, setWeatherStatusNote] = useState<string | null>(null);
  const [cityQuery, setCityQuery] = useState<string>('');
  const [citySearching, setCitySearching] = useState<boolean>(false);

  const isSafeLag =
    simulatedTemp >= brand.shipping.lagMinTemp && simulatedTemp <= brand.shipping.lagMaxTemp;

  const nextDeparture = useMemo(() => getNextShippingWindowLabel(), []);

  // Compute exact dynamic gradient percentages matching lagMinTemp & lagMaxTemp on SLIDER_MIN..SLIDER_MAX
  const scaleGradient = useMemo(() => {
    const span = SLIDER_MAX - SLIDER_MIN;
    const minPct = Math.max(2, Math.min(95, ((brand.shipping.lagMinTemp - SLIDER_MIN) / span) * 100));
    const maxPct = Math.max(minPct + 2, Math.min(98, ((brand.shipping.lagMaxTemp - SLIDER_MIN) / span) * 100));
    return `linear-gradient(90deg, #2563eb 0%, #38bdf8 ${(minPct - 1).toFixed(1)}%, #10b981 ${minPct.toFixed(
      1,
    )}%, #10b981 ${maxPct.toFixed(1)}%, #f59e0b ${(maxPct + 1).toFixed(1)}%, #ef4444 100%)`;
  }, [brand.shipping.lagMinTemp, brand.shipping.lagMaxTemp]);

  const applyDestBundle = useCallback((bundle: LocationWeatherBundle) => {
    setDestWeather(bundle);
    setSimulatedTemp(bundle.currentTemp);
    setSelectedDayIdx(null);
    setIsManualOverride(false);
    setWeatherStatusNote(null);
  }, []);

  // Automatic real-time detection on load: parallel Rimini (origin) + visitor location (destination)
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    (async () => {
      setWeatherLoading(true);
      const originPromise = fetchOpenMeteoBundle(
        ORIGIN_COORDS.lat,
        ORIGIN_COORDS.lon,
        ORIGIN_COORDS.city,
        'origin',
        controller.signal,
      ).catch(() => null);

      const destPromise = (async () => {
        const loc = await detectApproxLocationByIp(controller.signal);
        return fetchOpenMeteoBundle(loc.lat, loc.lon, loc.city, 'ip', controller.signal);
      })().catch(() => null);

      const [originRes, destRes] = await Promise.all([originPromise, destPromise]);
      if (!active || controller.signal.aborted) return;

      if (originRes) setOriginWeather(originRes);
      if (destRes) {
        applyDestBundle(destRes);
      } else {
        setWeatherStatusNote('Rilevamento automatico non disponibile: cerca la tua città o usa lo slider.');
      }
      setWeatherLoading(false);
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [applyDestBundle]);

  // Combined 4-day transit forecast (Today + next 3 days) comparing Rimini (origin) & visitor city (destination)
  const transitForecast = useMemo(() => {
    const baseDaily = destWeather?.daily ?? originWeather?.daily;
    if (!baseDaily || baseDaily.length === 0) return [];

    const rawDays = baseDaily.slice(0, 4).map((point, idx) => {
      const originDay = originWeather?.daily[idx] ?? null;
      const destDay = destWeather?.daily[idx] ?? point;
      const routeMin = originDay ? Math.min(originDay.min, destDay.min) : destDay.min;
      const routeMax = originDay ? Math.max(originDay.max, destDay.max) : destDay.max;
      // Representative transit average across origin & destination
      const routeAvg = originDay
        ? (originDay.min + originDay.max + destDay.min + destDay.max) / 4
        : (destDay.min + destDay.max) / 2;
      const routeRepTemp = Math.round(routeAvg);

      let status: 'safe' | 'cold' | 'hot' = 'safe';
      if (routeMax > brand.shipping.lagMaxTemp && routeMin >= brand.shipping.lagMinTemp) {
        status = 'hot';
      } else if (routeMin < brand.shipping.lagMinTemp) {
        status = 'cold';
      } else if (routeMax > brand.shipping.lagMaxTemp) {
        status = 'hot';
      }

      const dayMeta = formatDayShort(point.dateIso, idx);
      return {
        idx,
        ...dayMeta,
        originDay,
        destDay,
        routeMin,
        routeMax,
        routeAvg,
        routeRepTemp,
        status,
      };
    });

    return rawDays.map((day, idx) => {
      if (idx === 0) {
        return { ...day, trend: null as 'up' | 'down' | 'flat' | null, trendDelta: 0 };
      }
      const prevAvg = rawDays[idx - 1].routeAvg;
      const diff = day.routeAvg - prevAvg;
      const delta = Math.round(diff);
      const trend: 'up' | 'down' | 'flat' = diff >= 0.5 ? 'up' : diff <= -0.5 ? 'down' : 'flat';
      return { ...day, trend, trendDelta: delta };
    });
  }, [originWeather, destWeather, brand.shipping.lagMinTemp, brand.shipping.lagMaxTemp]);

  // Overall 3-day transit advisory & direction trend across Rimini -> Destination
  const transitSummary = useMemo(() => {
    if (transitForecast.length === 0) return null;
    const min3d = Math.min(...transitForecast.map((d) => d.routeMin));
    const max3d = Math.max(...transitForecast.map((d) => d.routeMax));
    const needsHeat = min3d < brand.shipping.lagMinTemp;
    const needsIce = max3d > brand.shipping.lagMaxTemp;

    const firstAvg = transitForecast[0].routeAvg;
    const futureDays = transitForecast.slice(1);
    const futureAvg =
      futureDays.length > 0
        ? futureDays.reduce((acc, d) => acc + d.routeAvg, 0) / futureDays.length
        : firstAvg;
    const overallDiff = futureAvg - firstAvg;
    const overallTrend: 'up' | 'down' | 'flat' =
      overallDiff >= 0.5 ? 'up' : overallDiff <= -0.5 ? 'down' : 'flat';

    let advice = 'Finestra 3 giorni ottimale sulla tratta per spedizione 24/48h con garanzia LAG.';
    let tone: 'safe' | 'cold' | 'hot' = 'safe';
    if (needsHeat && needsIce) {
      advice = 'Forte escursione termica nei prossimi 3 giorni: consigliata protezione termica dedicata.';
      tone = 'cold';
    } else if (needsHeat) {
      advice = `Minime fino a ${min3d}°C sulla tratta nei prossimi 3 giorni: consigliato Heatpack 40h o custodia gratuita.`;
      tone = 'cold';
    } else if (needsIce) {
      advice = `Massime fino a ${max3d}°C sulla tratta nei prossimi 3 giorni: consigliato Icepack o custodia gratuita.`;
      tone = 'hot';
    }

    return { min3d, max3d, advice, tone, overallTrend };
  }, [transitForecast, brand.shipping.lagMinTemp, brand.shipping.lagMaxTemp]);

  // Optional precise GPS button
  const handleDetectGps = () => {
    if (!('geolocation' in navigator)) {
      setWeatherStatusNote('Geolocalizzazione GPS non supportata dal browser.');
      return;
    }
    setWeatherLoading(true);
    setWeatherStatusNote(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          let label = 'Posizione GPS';
          try {
            const rev = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
                latitude,
              )}&longitude=${encodeURIComponent(longitude)}&localityLanguage=it`,
            );
            if (rev.ok) {
              const revJson = (await rev.json()) as {
                city?: string;
                locality?: string;
                principalSubdivision?: string;
              };
              label = revJson.city || revJson.locality || revJson.principalSubdivision || label;
            }
          } catch {
            /* keep default GPS label */
          }
          const bundle = await fetchOpenMeteoBundle(latitude, longitude, label, 'gps');
          applyDestBundle(bundle);
        } catch {
          setWeatherStatusNote('Impossibile leggere il meteo per la posizione GPS.');
        } finally {
          setWeatherLoading(false);
        }
      },
      () => {
        setWeatherLoading(false);
        setWeatherStatusNote('Permesso GPS negato: puoi cercare la tua città qui sotto.');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
    );
  };

  // Manual city live-weather + 3-day forecast lookup via Open-Meteo Geocoding
  const handleSearchCity = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = cityQuery.trim();
    if (!q) return;
    setCitySearching(true);
    setWeatherStatusNote(null);
    try {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=it&format=json`,
      );
      if (!geoRes.ok) throw new Error('Servizio città non disponibile');
      const geoData = (await geoRes.json()) as {
        results?: Array<{ name: string; country_code?: string; latitude: number; longitude: number }>;
      };
      const first = geoData.results?.[0];
      if (!first) {
        setWeatherStatusNote(`Nessuna città trovata per "${q}".`);
        return;
      }
      const cityLabel = first.country_code ? `${first.name} (${first.country_code})` : first.name;
      const bundle = await fetchOpenMeteoBundle(first.latitude, first.longitude, cityLabel, 'city');
      applyDestBundle(bundle);
      setCityQuery('');
    } catch {
      setWeatherStatusNote('Errore durante il controllo meteo. Riprova tra poco.');
    } finally {
      setCitySearching(false);
    }
  };

  const activeForecastDay = selectedDayIdx !== null ? transitForecast[selectedDayIdx] ?? null : null;
  const lagBandStartPct = Math.max(
    4,
    Math.min(92, ((brand.shipping.lagMinTemp - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN)) * 100),
  );
  const lagBandEndPct = Math.max(
    lagBandStartPct + 4,
    Math.min(96, ((brand.shipping.lagMaxTemp - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN)) * 100),
  );
  const verdictTone: 'safe' | 'cold' | 'hot' = isSafeLag
    ? 'safe'
    : simulatedTemp < brand.shipping.lagMinTemp
    ? 'cold'
    : 'hot';

  const renderCardFoot = (idx: number) => {
    if (idx === 0) {
      return (
        <div className="v2-ship-card-foot font-mono">
          <span>Min €{brand.shipping.minOrder}</span>
          <span style={{ color: '#6ee7b7' }}>Gratis ≥ €{brand.shipping.freeThreshold}</span>
        </div>
      );
    }
    if (idx === 1) {
      return (
        <div className="v2-log-week-strip compact" aria-label="Partenze Lunedì e Martedì">
          {WEEK_DAYS.map((d, dIdx) => (
            <span key={`${d.short}-${dIdx}`} className={`v2-log-day is-${d.state}`}>
              {d.short}
            </span>
          ))}
        </div>
      );
    }
    if (idx === 2) {
      return (
        <div className="v2-ship-card-foot font-mono" style={{ color: '#6ee7b7' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <ShieldCheck size={12} /> Finestra {brand.shipping.lagMinTemp}°C – {brand.shipping.lagMaxTemp}°C
          </span>
        </div>
      );
    }
    return (
      <div className="v2-ship-card-foot font-mono" style={{ color: '#fde68a' }}>
        <span>Rimini · Fiere</span>
        <span>Caparra {brand.shipping.depositPercent}%</span>
      </div>
    );
  };

  return (
    <section id="spedizioni" className="section">
      <div className="container">
        <div className="section-header v2-ship-header">
          <div>
            <span className="eyebrow">
              <EditableText path="shippingSection.eyebrow" label="Spedizioni Eyebrow" />
            </span>
            <h2 className="section-title">
              <EditableText path="shippingSection.title" label="Spedizioni Titolo" />
            </h2>
          </div>

          <div className="v2-next-ship-pill">
            <Truck size={15} color="#10b981" />
            <span>
              Prossima partenza: <strong>{nextDeparture}</strong>
            </span>
          </div>
        </div>

        {/* 1. Single Clean 4-Card Row — Essential Rules at a Glance */}
        <div className="v2-ship-pillars-row">
          {shippingSection.cards.map((card, idx) => {
            const meta = CARD_META[idx % CARD_META.length];
            const Icon = meta.icon;
            return (
              <div key={card.id} className={`v2-ship-pillar tone-${meta.tone}`}>
                <div className="v2-ship-pillar-head">
                  <div className={`v2-info-icon-box tone-${meta.tone}`}>
                    <Icon size={18} color={meta.color} />
                  </div>
                  <h3 className="v2-ship-pillar-title">
                    <EditableText
                      path={`shippingSection.cards.${idx}.title`}
                      label={`Card Spedizioni ${idx + 1} Titolo`}
                    />
                  </h3>
                </div>
                <p className="v2-ship-pillar-text">
                  <EditableText
                    path={`shippingSection.cards.${idx}.text`}
                    label={`Card Spedizioni ${idx + 1} Testo`}
                    multiline
                  />
                </p>
                {renderCardFoot(idx)}
              </div>
            );
          })}
        </div>

        {/* 2. Simplified, Intuitive Live Weather & LAG Console */}
        <div className="temp-meter-box v2-temp-console">
          {/* Calm Top Bar: Title + Live Route + Single Unified Search Pill */}
          <div className="v2-console-topbar">
            <div className="v2-console-title-block">
              <div className="v2-console-title-line">
                <span className="v2-console-title-icon">
                  <Thermometer size={16} color="var(--crimson-bright)" />
                </span>
                <h3 className="font-display v2-console-heading">
                  <EditableText path="shippingSection.simulatorTitle" label="Simulatore LAG Titolo" />
                </h3>
                {weatherLoading ? (
                  <span className="v2-console-route-chip">
                    <RefreshCw size={11} className="dev-spin" color="var(--crimson-bright)" />
                    Rilevo meteo...
                  </span>
                ) : destWeather ? (
                  <span className="v2-console-route-chip" title="Temperatura attuale da Rimini alla tua zona">
                    <span className={`v2-live-dot ${isManualOverride || selectedDayIdx !== null ? 'paused' : ''}`} />
                    {originWeather && (
                      <>
                        <span className="v2-route-muted">Rimini {originWeather.currentTemp}°</span>
                        <ArrowRight size={11} color="var(--crimson-bright)" />
                      </>
                    )}
                    <strong>
                      {destWeather.city} {destWeather.currentTemp}°C
                    </strong>
                  </span>
                ) : null}
              </div>
              <p className="v2-console-sub">
                <EditableText path="shippingSection.simulatorDesc" label="Simulatore LAG Descrizione" />
              </p>
            </div>

            <form className="v2-console-search-pill" onSubmit={handleSearchCity}>
              <Search size={14} className="v2-pill-search-ico" />
              <input
                type="text"
                className="v2-pill-search-input"
                placeholder="Cerca un'altra città..."
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                aria-label="Cerca una città per verificare il meteo"
              />
              <button
                type="button"
                className="v2-pill-gps-btn"
                onClick={handleDetectGps}
                title="Rileva automaticamente con GPS"
                aria-label="Usa posizione GPS"
              >
                <LocateFixed size={14} />
              </button>
              <button type="submit" className="v2-pill-submit-btn" disabled={citySearching}>
                {citySearching ? '...' : 'Cerca'}
              </button>
            </form>
          </div>

          {weatherStatusNote && (
            <div className="v2-weather-note" style={{ marginTop: 0 }}>
              {weatherStatusNote}
            </div>
          )}

          {/* Clean 2-Column Body */}
          <div className="v2-console-body">
            {/* Left: Friendly 4-Day Forecast Picker */}
            <div className="v2-console-col">
              <div className="v2-console-col-label">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span className="v2-console-step-title">Previsioni di viaggio (3 giorni)</span>
                  {transitSummary && (
                    <span
                      className={`v2-trend-summary-chip is-${transitSummary.overallTrend}`}
                      title="Andamento medio delle temperature nei prossimi 3 giorni rispetto a oggi"
                    >
                      {transitSummary.overallTrend === 'up' ? (
                        <>
                          <ArrowUpRight size={12} /> In rialzo
                        </>
                      ) : transitSummary.overallTrend === 'down' ? (
                        <>
                          <ArrowDownRight size={12} /> In calo
                        </>
                      ) : (
                        <>
                          <ArrowRight size={12} /> Stabile
                        </>
                      )}
                    </span>
                  )}
                </div>
                <span className="v2-console-hint">Tocca un giorno per simularlo</span>
              </div>

              {transitForecast.length > 0 ? (
                <div className="v2-day-cards-row">
                  {transitForecast.map((day) => {
                    const isSelected = selectedDayIdx === day.idx;
                    return (
                      <button
                        key={day.idx}
                        type="button"
                        className={`v2-day-card tone-${day.status} ${isSelected ? 'selected' : ''}`}
                        onClick={() => {
                          setSelectedDayIdx(day.idx);
                          setIsManualOverride(false);
                          setSimulatedTemp(day.routeRepTemp);
                        }}
                        aria-pressed={isSelected}
                      >
                        <div className="v2-day-card-top">
                          <span className="v2-day-name">{day.label}</span>
                          {day.isShipDay ? (
                            <span className="v2-day-ship-dot" title="Giorno di spedizione">
                              Invio
                            </span>
                          ) : day.trend ? (
                            <span
                              className={`v2-day-trend-arrow is-${day.trend}`}
                              title={
                                day.trend === 'up'
                                  ? `Più caldo rispetto al giorno precedente (+${Math.max(1, day.trendDelta)}°)`
                                  : day.trend === 'down'
                                  ? `Più freddo rispetto al giorno precedente (${Math.min(-1, day.trendDelta)}°)`
                                  : 'Temperatura stabile rispetto al giorno precedente'
                              }
                            >
                              {day.trend === 'up' ? (
                                <ArrowUpRight size={13} />
                              ) : day.trend === 'down' ? (
                                <ArrowDownRight size={13} />
                              ) : (
                                <ArrowRight size={12} />
                              )}
                            </span>
                          ) : null}
                        </div>

                        <div className="v2-day-range-row">
                          <div className="v2-day-range font-mono">
                            {day.routeMin}° <span className="v2-day-sep">/</span> {day.routeMax}°
                          </div>
                          {day.isShipDay && day.trend && (
                            <span
                              className={`v2-day-trend-arrow is-${day.trend}`}
                              title={
                                day.trend === 'up'
                                  ? `In aumento (+${Math.max(1, day.trendDelta)}°)`
                                  : day.trend === 'down'
                                  ? `In calo (${Math.min(-1, day.trendDelta)}°)`
                                  : 'Stabile'
                              }
                            >
                              {day.trend === 'up' ? (
                                <ArrowUpRight size={13} />
                              ) : day.trend === 'down' ? (
                                <ArrowDownRight size={13} />
                              ) : (
                                <ArrowRight size={12} />
                              )}
                            </span>
                          )}
                        </div>

                        <div className="v2-day-route-sub">
                          {day.originDay ? `Rimini ${day.originDay.min}°–${day.originDay.max}°` : day.sub}
                        </div>

                        <div className={`v2-day-badge tone-${day.status}`}>
                          {day.status === 'safe' ? (
                            <>
                              <CheckCircle2 size={11} /> Ideale
                            </>
                          ) : day.status === 'cold' ? (
                            <>
                              <Snowflake size={11} /> Heatpack
                            </>
                          ) : (
                            <>
                              <Flame size={11} /> Icepack
                            </>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="v2-console-forecast-empty">
                  <MapPin size={15} color="var(--text-muted)" />
                  <span>Inserisci la tua città qui sopra per vedere le temperature dei prossimi 3 giorni.</span>
                </div>
              )}
            </div>

            {/* Right: Single Unified Thermal Slider + Crystal-Clear Verdict */}
            <div className="v2-console-col v2-console-slider-col">
              <div className="v2-verdict-top">
                <div className="v2-verdict-copy">
                  <span className={`v2-verdict-pill tone-${verdictTone}`}>
                    {verdictTone === 'safe' ? (
                      <>
                        <CheckCircle2 size={13} /> Spedizione Ideale · LAG Attiva
                      </>
                    ) : verdictTone === 'cold' ? (
                      <>
                        <Snowflake size={13} /> Serve Heatpack 40h (Incluso)
                      </>
                    ) : (
                      <>
                        <Flame size={13} /> Serve Icepack Gel (Incluso)
                      </>
                    )}
                  </span>

                  <div className="v2-verdict-context">
                    {activeForecastDay ? (
                      <span>
                        Media tratta <strong>{activeForecastDay.label}</strong>
                      </span>
                    ) : destWeather && !isManualOverride ? (
                      <span>
                        Temperatura live a <strong>{destWeather.city}</strong>
                      </span>
                    ) : (
                      <span>Simulazione manuale</span>
                    )}
                    {destWeather && (isManualOverride || selectedDayIdx !== null) && (
                      <button
                        type="button"
                        className="v2-console-reset-link"
                        onClick={() => {
                          setSimulatedTemp(destWeather.currentTemp);
                          setSelectedDayIdx(null);
                          setIsManualOverride(false);
                        }}
                      >
                        ↻ Live ({destWeather.currentTemp}°C)
                      </button>
                    )}
                  </div>
                </div>

                <div className={`v2-verdict-temp font-mono tone-${verdictTone}`}>
                  {simulatedTemp}°C
                </div>
              </div>

              {/* Single Unified Gradient Range Slider (No Double Bar!) */}
              <div className="v2-unified-slider-wrap">
                <div className="v2-slider-track-shell">
                  <div className="v2-slider-track-bg" style={{ background: scaleGradient }}>
                    <span className="v2-slider-tick" style={{ left: `${lagBandStartPct}%` }} />
                    <span className="v2-slider-tick" style={{ left: `${lagBandEndPct}%` }} />
                  </div>
                  <input
                    type="range"
                    min={SLIDER_MIN}
                    max={SLIDER_MAX}
                    value={clampSlider(simulatedTemp)}
                    onChange={(e) => {
                      setSimulatedTemp(Number(e.target.value));
                      setSelectedDayIdx(null);
                      setIsManualOverride(true);
                    }}
                    className="v2-unified-range"
                    aria-label="Simula temperatura esterna in gradi Celsius"
                  />
                </div>
                <div className="v2-slider-labels">
                  <span>Min {SLIDER_MIN}°C</span>
                  <span style={{ color: '#6ee7b7', fontWeight: 500 }}>
                    Ideale {brand.shipping.lagMinTemp}°–{brand.shipping.lagMaxTemp}°C
                  </span>
                  <span>Max {SLIDER_MAX}°C</span>
                </div>
              </div>

              {/* Single Reassuring Human Explanation */}
              <div className={`v2-reassurance-line tone-${verdictTone}`}>
                {verdictTone === 'safe' ? (
                  <ShieldCheck size={16} color="#34d399" style={{ flexShrink: 0, marginTop: '1px' }} />
                ) : (
                  <AlertTriangle size={16} color="#fbbf24" style={{ flexShrink: 0, marginTop: '1px' }} />
                )}
                <span>
                  {verdictTone === 'safe'
                    ? 'Perfetto per spedire subito in 24/48h con garanzia arrivo vivo (video unboxing richiesto).'
                    : transitSummary && !isManualOverride && selectedDayIdx === null
                    ? transitSummary.advice
                    : 'Spediamo con protezione termica dedicata oppure teniamo al sicuro i tuoi animali gratis fino a meteo favorevole.'}
                </span>
              </div>
            </div>
          </div>

          <div className="v2-console-footer">
            <span>
              <MapPin size={12} style={{ verticalAlign: '-2px', marginRight: '5px', color: 'var(--crimson-bright)' }} />
              Partenza &amp; ritiro a mano: <EditableText path="brand.address" label="Indirizzo Sede" />
            </span>
            <span>Box termico in polistirolo sempre incluso</span>
          </div>
        </div>
      </div>
    </section>
  );
};
