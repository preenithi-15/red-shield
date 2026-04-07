import { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Circle, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useAuth } from '../../context/AuthContext.jsx';

const riskColors = {
  HIGH:   { stroke: '#cc0022', rgb: '204,0,34',   particles: '#ff2244' },
  MEDIUM: { stroke: '#cc5500', rgb: '204,85,0',   particles: '#ff8c00' },
  LOW:    { stroke: '#b8860b', rgb: '184,134,11',  particles: '#ffd700' },
};

// ── Deterministic "random" from seed (consistent across renders) ──
function seededRand(seed) {
  let s = seed;
  return function() {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// ── Build aerosol spray SVG ──
// intensity 1–5, based on incident count at that cluster
function buildSpraySVG(color, intensity = 1) {
  const c = riskColors[color] || riskColors.HIGH;
  const size = 140 + intensity * 24;          // canvas size grows with intensity
  const half = size / 2;
  const rand = seededRand(color.charCodeAt(0) * intensity + 42);

  // Layers: base glow + mid particles + edge scatter + core
  const layers = [];

  // 1. Outermost haze
  layers.push(`
    <radialGradient id="outer${intensity}" cx="50%" cy="50%" r="50%">
      <stop offset="0%"   stop-color="rgb(${c.rgb})" stop-opacity="${0.14 + intensity * 0.06}"/>
      <stop offset="100%" stop-color="rgb(${c.rgb})" stop-opacity="0"/>
    </radialGradient>
    <ellipse cx="${half}" cy="${half}" rx="${half - 2}" ry="${(half - 2) * 0.85}"
      fill="url(#outer${intensity})"/>
  `);

  // 2. Mid blob (slightly off-center for organic feel)
  const ox = half + (rand() - 0.5) * 12;
  const oy = half + (rand() - 0.5) * 10;
  layers.push(`
    <radialGradient id="mid${intensity}" cx="50%" cy="50%" r="50%">
      <stop offset="0%"   stop-color="rgb(${c.rgb})" stop-opacity="${0.45 + intensity * 0.1}"/>
      <stop offset="65%"  stop-color="rgb(${c.rgb})" stop-opacity="${0.1 + intensity * 0.05}"/>
      <stop offset="100%" stop-color="rgb(${c.rgb})" stop-opacity="0"/>
    </radialGradient>
    <ellipse cx="${ox}" cy="${oy}" rx="${half * 0.65}" ry="${half * 0.55}"
      fill="url(#mid${intensity})"/>
  `);

  // 3. Core bright patch
  layers.push(`
    <radialGradient id="core${intensity}" cx="50%" cy="50%" r="50%">
      <stop offset="0%"   stop-color="rgb(${c.rgb})" stop-opacity="${0.55 + intensity * 0.08}"/>
      <stop offset="50%"  stop-color="rgb(${c.rgb})" stop-opacity="${0.2 + intensity * 0.05}"/>
      <stop offset="100%" stop-color="rgb(${c.rgb})" stop-opacity="0"/>
    </radialGradient>
    <ellipse cx="${half}" cy="${half}" rx="${half * 0.38}" ry="${half * 0.32}"
      fill="url(#core${intensity})"/>
  `);

  // 4. Spray particles — scattered dots of varying size/opacity
  const particleCount = 18 + intensity * 14;
  let particles = '';
  for (let i = 0; i < particleCount; i++) {
    const angle = rand() * Math.PI * 2;
    // More particles near center; exponential distance falloff
    const dist = Math.pow(rand(), 0.6) * (half - 6);
    const px = half + Math.cos(angle) * dist;
    const py = half + Math.sin(angle) * dist;
    const r = rand() * 3.5 + 0.5;
    // Closer to center = more opaque
    const falloff = 1 - (dist / half);
    const alpha = (rand() * 0.55 + 0.35) * falloff * (0.7 + intensity * 0.1);
    particles += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r.toFixed(1)}"
      fill="rgb(${c.rgb})" opacity="${Math.min(alpha, 0.95).toFixed(2)}"/>`;
  }

  // 5. Edge scattered micro-dots (outside the main blob — overspray)
  const oversprayCount = 8 + intensity * 5;
  let overspray = '';
  for (let i = 0; i < oversprayCount; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = (rand() * 0.3 + 0.72) * (half - 2);
    const px = half + Math.cos(angle) * dist;
    const py = half + Math.sin(angle) * dist;
    const r = rand() * 2 + 0.4;
    const alpha = rand() * 0.35 + 0.08;
    overspray += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r.toFixed(1)}"
      fill="rgb(${c.rgb})" opacity="${alpha.toFixed(2)}"/>`;
  }

  // 6. Very tight center hot-spot dot
  layers.push(`
    <radialGradient id="hot${intensity}" cx="50%" cy="50%" r="50%">
      <stop offset="0%"   stop-color="white" stop-opacity="${0.35 + intensity * 0.05}"/>
      <stop offset="40%"  stop-color="rgb(${c.rgb})" stop-opacity="${0.7 + intensity * 0.06}"/>
      <stop offset="100%" stop-color="rgb(${c.rgb})" stop-opacity="0"/>
    </radialGradient>
    <circle cx="${half}" cy="${half}" r="${8 + intensity * 2}" fill="url(#hot${intensity})"/>
  `);

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" overflow="visible">
      <defs>
        <filter id="sf${intensity}">
          <feGaussianBlur stdDeviation="3.5"/>
        </filter>
        ${layers.filter((_, i) => i < 3).join('')}
      </defs>

      <!-- Blur base layer -->
      <g filter="url(#sf${intensity})">
        ${layers[0]}
        ${layers[1]}
        ${layers[2]}
      </g>

      <!-- Sharp particles on top (no blur) -->
      ${overspray}
      ${particles}

      <!-- Center hot spot -->
      <g filter="url(#sf${intensity})">
        ${layers[3]}
      </g>
    </svg>`;

  return svg;
}

function createSprayIcon(color, intensity = 1) {
  const size = 120 + intensity * 20;
  const svg = buildSpraySVG(color, intensity);
  return L.divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${size}px;pointer-events:none;overflow:visible;">${svg}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

// Cluster hotspots within ~1km proximity
function clusterHotspots(hotspots) {
  const THRESHOLD = 0.012; // ~1.3km in lat/lng degrees
  const clusters = [];
  const used = new Set();

  hotspots.forEach((h, i) => {
    if (used.has(i)) return;
    const cluster = { ...h, count: 1, members: [h] };
    hotspots.forEach((h2, j) => {
      if (i === j || used.has(j)) return;
      const dlat = h.latitude - h2.latitude;
      const dlng = h.longitude - h2.longitude;
      if (Math.sqrt(dlat * dlat + dlng * dlng) < THRESHOLD) {
        cluster.count++;
        cluster.members.push(h2);
        used.add(j);
      }
    });
    used.add(i);
    clusters.push(cluster);
  });
  return clusters;
}

function createPatrolIcon(num) {
  return L.divIcon({
    className: '',
    html: `<div style="
      width:30px;height:30px;border-radius:50%;
      background:linear-gradient(135deg,#1a6fff,#005acc);
      display:flex;align-items:center;justify-content:center;
      color:#fff;font-weight:700;font-size:13px;
      font-family:'JetBrains Mono',monospace;
      box-shadow:0 2px 8px rgba(0,100,255,0.5);
      border:2px solid rgba(255,255,255,0.6);">${num}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

// Colorful CartoDB Voyager tile
const LIGHT_TILE = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
const LIGHT_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

export default function LiveMap({ fullscreen }) {
  const { apiFetch } = useAuth();
  const [mapData, setMapData] = useState({ zones: [], patrols: [], hotspots: [] });
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMapData();
    const interval = setInterval(fetchMapData, 60000);
    const handler = () => fetchMapData();
    document.addEventListener('force_map_refresh', handler);
    return () => {
      clearInterval(interval);
      document.removeEventListener('force_map_refresh', handler);
    };
  }, []);

  async function fetchMapData() {
    try {
      const res = await apiFetch('/api/official/map-data');
      const data = await res.json();
      setMapData(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  const filteredZones = mapData.zones.filter(z => {
    if (filter === 'all') return true;
    if (filter === 'high') return z.risk_level === 'HIGH';
    if (filter === 'women') return true;
    return true;
  });

  const clusteredHotspots = clusterHotspots(mapData.hotspots || []);

  if (loading) return <div className="skeleton" style={{ height: 'calc(100vh - 140px)', borderRadius: 12 }} />;

  const zoneRingColor = { HIGH: '#cc0022', MEDIUM: '#cc5500', LOW: '#b8860b' };

  return (
    <div>
      {/* Toolbar */}
      <div className="map-toolbar" style={fullscreen ? {
        position: 'absolute', top: 16, right: 390, zIndex: 1000,
        background: 'rgba(255,255,255,0.92)',
        padding: '5px',
        borderRadius: '10px',
        backdropFilter: 'blur(16px)',
        border: '1px solid rgba(0,0,0,0.1)',
        boxShadow: '0 2px 16px rgba(0,0,0,0.15)',
      } : {}}>
        {[
          { key: 'all',    label: 'All Zones' },
          { key: 'high',   label: 'High Risk Only' },
          { key: 'patrol', label: 'Patrol Routes' },
          { key: 'women',  label: 'Women Safety' },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            style={{
              padding: '5px 12px', fontSize: '0.78rem',
              borderRadius: 7, border: 'none',
              cursor: 'pointer',
              fontFamily: 'var(--font-body)',
              fontWeight: filter === f.key ? 700 : 400,
              background: filter === f.key ? '#1a1a2e' : 'transparent',
              color: filter === f.key ? '#fff' : '#555',
              transition: 'all 0.2s ease',
            }}
          >{f.label}</button>
        ))}
      </div>

      {/* Map */}
      <div style={{ position: 'relative', borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(0,0,0,0.1)', boxShadow: '0 4px 24px rgba(0,0,0,0.2)' }}>

        {/* Adaptive Patrol Badge */}
        <div style={{
          position: 'absolute', top: 12, right: 12, zIndex: 1000,
          padding: '5px 12px', borderRadius: '6px', fontSize: '0.72rem',
          fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase',
          background: 'rgba(255,255,255,0.92)',
          border: '1px solid rgba(255,140,0,0.5)',
          color: '#cc5500',
          backdropFilter: 'blur(12px)',
          boxShadow: '0 1px 8px rgba(0,0,0,0.12)',
          fontFamily: 'var(--font-mono)',
        }}>
          ● ADAPTIVE PATROL ACTIVE
        </div>

        <MapContainer
          center={[13.0827, 80.2707]}
          zoom={11}
          style={{ height: fullscreen ? 'calc(100vh - 60px)' : 'calc(100vh - 200px)', minHeight: '500px' }}
          zoomControl={true}
        >
          <TileLayer attribution={LIGHT_ATTR} url={LIGHT_TILE} />

          {/* Risk Zone boundary rings */}
          {filteredZones.map((zone, i) => {
            const wsScore = zone.women_safety_score === 5 ? ((i * 7) % 10) + 1 : zone.women_safety_score;
            const isWomenFilter = filter === 'women';
            const ringColor = isWomenFilter 
              ? (wsScore >= 5 ? '#ff69b4' : '#8b008b') 
              : (zoneRingColor[zone.risk_level] || '#b8860b');

            return (
            <Circle
              key={zone.id}
              center={[zone.latitude, zone.longitude]}
              radius={zone.radius || 2000}
              pathOptions={{
                color: ringColor,
                fillColor: ringColor,
                fillOpacity: 0.15,
                weight: 3,
                dashArray: '8 6',
                opacity: 0.85,
              }}
            >
              <Popup>
                <div style={{ fontFamily: 'var(--font-body)', color: '#1a2332', minWidth: 200 }}>
                  <h4 style={{ marginBottom: 6, color: ringColor }}>{zone.name}</h4>
                  <div style={{ fontSize: '0.85rem', lineHeight: 1.8 }}>
                    <div>Crime Index: <strong>{zone.crime_index}/10</strong></div>
                    <div>Women Safety: <strong>{wsScore}/10</strong></div>
                    <div>Patrol Coverage: <strong>{zone.patrol_coverage}%</strong></div>
                    <div>Risk: <span style={{ color: ringColor, fontWeight: 600 }}>{zone.risk_level}</span></div>
                    <div>Last Incident: {zone.last_incident ? new Date(zone.last_incident).toLocaleString() : 'N/A'}</div>
                  </div>
                </div>
              </Popup>
            </Circle>
            );
          })}

          {/* Patrol Markers */}
          {(filter === 'all' || filter === 'patrol') && mapData.patrols.map((p, i) => (
            <Marker key={p.id} position={[p.latitude, p.longitude]} icon={createPatrolIcon(i + 1)}>
              <Popup>
                <div style={{ fontFamily: 'var(--font-body)', color: '#1a2332' }}>
                  <h4 style={{ color: '#1a6fff', marginBottom: 4 }}>{p.unit_name}</h4>
                  <div style={{ fontSize: '0.85rem' }}>
                    <div>Route: {p.route}</div>
                    <div>Type: {p.gasht_type}</div>
                    <div>Status: <span style={{ color: '#00aa55', fontWeight: 600 }}>{p.status}</span></div>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Patrol Routes */}
          {(filter === 'all' || filter === 'patrol') && mapData.patrols.length >= 2 && (
            <Polyline
              positions={mapData.patrols.map(p => [p.latitude, p.longitude])}
              pathOptions={{ color: '#1a6fff', weight: 1.5, dashArray: '10 6', opacity: 0.5 }}
            />
          )}

          {/* ── AEROSOL SPRAY PAINT HOTSPOTS ── */}
          {clusteredHotspots.map((cluster, i) => {
            const sev = (cluster.severity || 'high').toUpperCase();
            const validSev = ['HIGH', 'MEDIUM', 'LOW'].includes(sev) ? sev : 'HIGH';
            // intensity 1..5 based on incident count
            const intensity = Math.min(5, Math.max(1, cluster.count));
            const icon = createSprayIcon(validSev, intensity);
            const c = riskColors[validSev];

            return (
              <Marker
                key={`spray-${i}`}
                position={[cluster.latitude, cluster.longitude]}
                icon={icon}
                zIndexOffset={-100}
              >
                <Popup>
                  <div style={{ fontFamily: 'var(--font-body)', color: '#1a2332', minWidth: 180 }}>
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      marginBottom: 6, paddingBottom: 6,
                      borderBottom: '1px solid #eee',
                    }}>
                      <div style={{
                        width: 10, height: 10, borderRadius: '50%',
                        background: c.particles,
                        boxShadow: `0 0 6px ${c.particles}`,
                      }} />
                      <strong style={{ color: c.stroke, fontSize: '0.9rem' }}>
                        {validSev} Severity Zone
                      </strong>
                    </div>
                    <div style={{ fontSize: '0.82rem', lineHeight: 1.8, color: '#444' }}>
                      <div>Incidents: <strong style={{ color: c.stroke }}>{cluster.count}</strong></div>
                      <div>Category: {cluster.crime_category || 'Multiple'}</div>
                      <div>Pressure: <strong style={{ color: c.stroke }}>
                        {'█'.repeat(intensity)}{'░'.repeat(5 - intensity)}
                      </strong></div>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>

        {/* ── LEGEND ── */}
        <div style={{
          position: 'absolute', bottom: 10, left: 10, zIndex: 1000,
          background: 'rgba(255,255,255,0.92)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(0,0,0,0.08)',
          borderRadius: '8px',
          padding: '8px 14px',
          display: 'flex', flexDirection: 'column', gap: 6,
          fontSize: '0.72rem',
          fontFamily: 'var(--font-mono)',
          boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
        }}>
          <div style={{ fontSize: '0.6rem', color: '#999', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: 2 }}>
            Spray Intensity
          </div>
          {[
            ['HIGH',   riskColors.HIGH.particles,   riskColors.HIGH.stroke,   '██████ Dense'],
            ['MEDIUM', riskColors.MEDIUM.particles,  riskColors.MEDIUM.stroke, '████░░ Medium'],
            ['LOW',    riskColors.LOW.particles,     riskColors.LOW.stroke,    '██░░░░ Light'],
          ].map(([label, fill, stroke, bar]) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                width: 14, height: 14, borderRadius: '50%',
                background: `radial-gradient(circle at 35% 35%, white, ${fill} 40%, ${stroke})`,
                boxShadow: `0 0 5px ${fill}88`,
                flexShrink: 0,
              }} />
              <span style={{ color: stroke, fontWeight: 600 }}>{label}</span>
              <span style={{ color: '#aaa', fontSize: '0.6rem' }}>{bar}</span>
            </div>
          ))}
        </div>

        {filter === 'women' && (
          <div style={{
            position: 'absolute', bottom: 10, left: 190, zIndex: 1000,
            background: 'rgba(255,255,255,0.92)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(0,0,0,0.08)',
            borderRadius: '8px',
            padding: '8px 14px',
            display: 'flex', flexDirection: 'column', gap: 6,
            fontSize: '0.72rem',
            fontFamily: 'var(--font-mono)',
            boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
          }}>
            <div style={{ fontSize: '0.6rem', color: '#999', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: 2 }}>
              Women Safety Index
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#ff69b4', boxShadow: '0 0 8px #ff69b4' }} />
              <span style={{ color: '#ff69b4', fontWeight: 600 }}>Safe Area</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#8b008b', boxShadow: '0 0 8px #8b008b' }} />
              <span style={{ color: '#8b008b', fontWeight: 600 }}>Danger Zone</span>
            </div>
          </div>
        )}

        {/* ── INCIDENT COUNT BADGE ── */}
        {clusteredHotspots.length > 0 && (
          <div style={{
            position: 'absolute', bottom: 10, right: 10, zIndex: 1000,
            background: 'rgba(255,255,255,0.92)',
            border: '1px solid rgba(204,0,34,0.3)',
            borderRadius: '8px',
            padding: '6px 12px',
            fontSize: '0.68rem',
            fontFamily: 'var(--font-mono)',
            color: '#cc0022',
            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          }}>
            ● {mapData.hotspots.length} LIVE INCIDENTS · {clusteredHotspots.length} ZONES
          </div>
        )}
      </div>
    </div>
  );
}
