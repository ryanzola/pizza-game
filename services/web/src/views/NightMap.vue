<template>
  <div class="nm-root" :class="{ 'nm-menu-open': menuOpen }">
    <div ref="mapEl" class="nm-map" aria-label="Map of your delivery area"></div>

    <!-- Top HUD -->
    <div class="nm-top">
      <button v-if="!hasActiveSession" class="nm-chip nm-start" @click="startSession">
        <span class="nm-chip-dot nm-off"></span>
        <span>Start session</span>
      </button>
      <div v-else class="nm-chip">
        <span class="nm-chip-dot nm-on"></span>
        <span>{{ statusText }}</span>
      </div>
      <div class="nm-chip nm-cash" aria-label="Cash on hand">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v10M15 9.5c0-1.4-1.3-2.5-3-2.5s-3 1-3 2.2c0 3.3 6 1.7 6 4.6 0 1.2-1.3 2.2-3 2.2s-3-1.1-3-2.5" /></svg>
        <span>{{ cashText }}</span>
      </div>
    </div>

    <p v-if="signalText" class="nm-signal" role="status">{{ signalText }}</p>

    <button v-if="!following" class="nm-round nm-recenter" aria-label="Recenter map on me" @click="recenter">
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="6" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" /></svg>
    </button>

    <!-- Arrived somewhere / next stop -->
    <button v-if="hereKey" class="nm-next nm-here" @click="openPlace(hereKey)">
      <span class="nm-next-body">
        <span class="nm-next-kicker">You're here</span>
        <span class="nm-next-address">{{ pois[hereKey].name }}</span>
        <span class="nm-next-sub">Tap to open</span>
      </span>
    </button>
    <router-link v-else-if="nextStop" :to="`/deliveries/${nextStop.order.id}`" class="nm-next">
      <span class="nm-next-arrow">
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" :style="{ transform: `rotate(${nextStop.bearing ?? 0}deg)` }"><path d="M12 2 L19 21 L12 17 L5 21 Z" /></svg>
      </span>
      <span class="nm-next-body">
        <span class="nm-next-kicker">Next stop<template v-if="nextStop.where"> · {{ nextStop.where }}</template></span>
        <span class="nm-next-address">{{ nextStop.address }}</span>
        <span class="nm-next-sub">{{ nextStop.town }} · {{ nextStop.itemCount }} {{ nextStop.itemCount === 1 ? 'item' : 'items' }}</span>
      </span>
      <span v-if="nextStop.order.is_vip" class="nm-vip">VIP</span>
    </router-link>
    <div v-else class="nm-next nm-next-empty">
      <span class="nm-next-body">
        <span class="nm-next-address">No deliveries in your bag</span>
        <span class="nm-next-sub">Head to the pizzeria to pick up orders.</span>
      </span>
    </div>

    <!-- Menu, opened from the big button -->
    <div v-if="menuOpen" class="nm-scrim" @click="menuOpen = false"></div>
    <nav v-if="menuOpen" class="nm-menu" aria-label="Game menu">
      <component :is="item.to ? 'router-link' : 'button'" v-for="item in menuItems" :key="item.label" :to="item.to" class="nm-menu-item" @click="item.place && openPlace(item.place)">
        <span class="nm-menu-icon">
          <span v-if="item.to === '/pizzeria' && stockStatus !== 'ok'" class="nm-alert" :class="stockStatus === 'out' ? 'nm-alert-out' : 'nm-alert-low'">!</span>
          <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path v-for="d in item.paths" :key="d" :d="d" /></svg>
        </span>
        <span class="nm-menu-label">{{ item.label }}</span>
      </component>
    </nav>

    <!-- Bottom controls -->
    <div class="nm-bottom">
      <router-link to="/deliveries" class="nm-round" :aria-label="`My deliveries, ${stops.length} active`">
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5 9-5z" /><path d="M3 13l9 5 9-5" /></svg>
        <span v-if="stops.length" class="nm-badge">{{ stops.length }}</span>
      </router-link>
      <button class="nm-main" :aria-label="menuOpen ? 'Close menu' : 'Open menu'" :aria-expanded="menuOpen" @click="menuOpen = !menuOpen">
        <span v-if="!menuOpen && stockStatus !== 'ok'" class="nm-alert nm-alert-main" :class="stockStatus === 'out' ? 'nm-alert-out' : 'nm-alert-low'" aria-label="Shop stock needs attention">!</span>
        <svg v-if="menuOpen" aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
        <svg v-else aria-hidden="true" width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 L21 19 Q12 23 3 19 Z" /><circle cx="11" cy="12" r="1.5" /><circle cx="14.5" cy="16.5" r="1.5" /><circle cx="9" cy="17" r="1.2" /></svg>
      </button>
      <router-link to="/profile" class="nm-round" aria-label="Profile and achievements">
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0V4z" /><path d="M8 6H4a4 4 0 0 0 4 4M16 6h4a4 4 0 0 1-4 4M12 13v4M8 20h8" /></svg>
      </router-link>
    </div>

    <!-- The place you're at (or peeking into), over the map -->
    <transition name="nm-sheet">
      <section v-if="sheet" class="nm-sheet" :aria-label="pois[sheet].name">
        <div class="nm-sheet-body">
          <Bank v-if="sheet === 'bank'" />
          <Home v-else :key="sheet" :place="sheet" />
        </div>
        <div class="nm-sheet-dock">
          <button class="nm-sheet-close" aria-label="Back to the map" @click="closeSheet">
            <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
      </section>
    </transition>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { useStore } from 'vuex';
import { Map as MapLibreMap, Marker, setWorkerUrl } from 'maplibre-gl';
// MapLibre ships its worker as a separate, self-contained file. Take its URL
// untouched (?url): letting Vite re-bundle it (?worker) breaks it in production.
import mapWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import pois from '../../../../functions/data/pois.json';
import Home from './Home.vue';
import Bank from './Bank.vue';
import { formatDistance, bearingToCompass } from '../store/storeUtils';

const STYLE_URL = 'https://tiles.openfreemap.org/styles/dark';
const FOLLOW_ZOOM = 14.4;
const POI_KEYS = ['pizzeria', 'bank', 'depot', 'bakery'];

setWorkerUrl(mapWorkerUrl);

const store = useStore();
const mapEl = ref(null);
const following = ref(true);
let map = null;
let playerMarker = null;
let stopMarkers = [];

const player = computed(() => store.state.location.player);
const hasFix = computed(() => store.getters['location/hasFreshFix']);
const hasActiveSession = computed(() => store.getters.hasActiveSession);

// Active stops, nearest first when we know where the player is.
const stops = computed(() => {
  const distanceTo = store.getters['location/distanceTo'];
  return (store.getters['orders/selectedOrders'] || [])
    .filter(o => o.status !== 'delivered' && o.status !== 'cancelled')
    .map(order => ({ order, rel: distanceTo(order.latitude, order.longitude) }))
    .sort((a, b) => (a.rel?.distance ?? Infinity) - (b.rel?.distance ?? Infinity));
});

const nextStop = computed(() => {
  const first = stops.value[0];
  if (!first) return null;
  const { order, rel } = first;
  return {
    order,
    bearing: rel?.bearing ?? null,
    where: rel ? `${formatDistance(rel.distance)} ${bearingToCompass(rel.bearing)}` : '',
    address: order.address ? `${order.address.number} ${order.address.street}` : order.address_name,
    town: order.address ? order.address.town : order.town,
    itemCount: order.items?.length ?? 0,
  };
});

// Which fixed place the player is at right now, if any.
const hereKey = computed(() => {
  const g = store.getters;
  if (g['location/isNearPizzeria']) return 'pizzeria';
  if (g['location/isNearBank']) return 'bank';
  if (g['location/isNearBakery']) return 'bakery';
  if (g['location/isNearRestaurantDepot']) return 'depot';
  return null;
});

// Places aren't pages: the one you're at slides up over the map. The pizzeria
// and bank can also be opened from anywhere to look (their actions stay locked
// until you're there); the bakery and depot only open on site.
const sheet = ref(null); // null | 'pizzeria' | 'bank' | 'bakery' | 'depot'
const canOpen = (key) => key === 'pizzeria' || key === 'bank' || key === hereKey.value;
const openPlace = (key) => {
  if (!canOpen(key)) return;
  menuOpen.value = false;
  sheet.value = key;
};
const closeSheet = () => {
  sheet.value = null;
  // The place screen stops the stock listener when it closes; the map's
  // low-stock badge still needs it.
  store.dispatch('inventory/listenToInventory');
};

const menuOpen = ref(false);
// 'ok' | 'low' | 'out' — the shop needs restocking.
const stockStatus = computed(() => store.getters['inventory/stockStatus']);
const menuItems = [
  { place: 'pizzeria', label: 'Pizzeria', paths: ['M4 21V9l8-6 8 6v12', 'M10 21v-6h4v6'] },
  { to: '/pizzeria', label: 'My shop', paths: ['M3 9l1.5-5h15L21 9', 'M4 9v11h16V9', 'M3 9a3 3 0 0 0 6 0a3 3 0 0 0 6 0a3 3 0 0 0 6 0'] },
  { place: 'bank', label: 'Bank', paths: ['M3 10l9-6 9 6', 'M5 10v8M10 10v8M14 10v8M19 10v8', 'M3 21h18'] },
  { to: '/info', label: 'Info', paths: ['M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18z', 'M12 11v6', 'M12 7.5v.5'] },
];

// Same wording as the place screen, so the player hears one voice.
const signalText = computed(() => ({
  unsupported: 'This browser does not support location. Try Safari or Chrome.',
  denied: 'Location permission is denied. Enable it in Settings to play.',
  unavailable: 'Waiting for GPS signal…',
  stale: 'GPS signal lost. Deliveries paused until it returns.',
  poor: 'GPS signal weak. Deliveries may not register.',
}[store.getters['location/signalQuality']] ?? null));

const startSession = () => store.dispatch('start_session');

const statusText = computed(() => {
  if (!stops.value.length) return 'On the clock';
  return `${stops.value.length} ${stops.value.length === 1 ? 'stop' : 'stops'} left`;
});

const cashText = computed(() => Number(store.state.user?.bank_amount ?? 0).toFixed(2));

const playerLngLat = () => (hasFix.value ? [player.value.longitude, player.value.latitude] : null);

// The stock dark style is neutral grey; repaint it to the Night Map palette.
const repaint = () => {
  const set = (id, prop, value) => { try { map.setPaintProperty(id, prop, value); } catch { /* layer shape differs; skip */ } };
  for (const layer of map.getStyle().layers) {
    const { id, type } = layer;
    if (type === 'background') set(id, 'background-color', '#05070D');
    else if (type === 'fill') {
      if (id.startsWith('water')) set(id, 'fill-color', '#071320');
      else if (/park|wood/.test(id)) set(id, 'fill-color', '#08130F');
      else set(id, 'fill-color', '#0A0F1A');
    } else if (type === 'line') {
      if (id.startsWith('waterway')) set(id, 'line-color', '#071320');
      else if (/casing/.test(id)) set(id, 'line-color', '#05070D');
      else if (/motorway|major/.test(id)) set(id, 'line-color', '#263A60');
      else if (/highway|road/.test(id)) set(id, 'line-color', '#18243C');
      else set(id, 'line-color', '#0F1626');
    } else if (type === 'symbol') {
      set(id, 'text-color', id.startsWith('place') ? '#9AA7BD' : '#6E7F9C');
      set(id, 'text-halo-color', '#05070D');
    }
  }
};

const el = (className, html = '') => {
  const node = document.createElement('div');
  node.className = className;
  node.innerHTML = html;
  return node;
};

const drawStops = () => {
  if (!map) return;
  stopMarkers.forEach(m => m.remove());
  stopMarkers = stops.value.map(({ order }, i) => {
    const node = el(`nm-pin ${order.is_vip ? 'nm-pin-vip' : i === 0 ? 'nm-pin-next' : 'nm-pin-later'}`, `<span>${i + 1}</span>`);
    return new Marker({ element: node }).setLngLat([order.longitude, order.latitude]).addTo(map);
  });

  // Straight-line hops (player → nearest → next…), not a driving route.
  const here = playerLngLat();
  const coords = [...(here ? [here] : []), ...stops.value.map(({ order }) => [order.longitude, order.latitude])];
  map.getSource('nm-route')?.setData({
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: coords.length > 1 ? coords : [] },
  });
};

const drawPlayer = () => {
  if (!map) return;
  const here = playerLngLat();
  if (!here) { playerMarker?.remove(); playerMarker = null; return; }
  if (!playerMarker) playerMarker = new Marker({ element: el('nm-player') }).setLngLat(here).addTo(map);
  else playerMarker.setLngLat(here);
  if (following.value) map.easeTo({ center: here, duration: 600 });
};

const recenter = () => {
  following.value = true;
  const here = playerLngLat() ?? [pois.pizzeria.longitude, pois.pizzeria.latitude];
  map.easeTo({ center: here, zoom: FOLLOW_ZOOM, duration: 600 });
};

onMounted(() => {
  store.dispatch('orders/fetchSelectedOrders');
  store.dispatch('inventory/listenToInventory');
  map = new MapLibreMap({
    container: mapEl.value,
    style: STYLE_URL,
    center: playerLngLat() ?? [pois.pizzeria.longitude, pois.pizzeria.latitude],
    zoom: FOLLOW_ZOOM,
    attributionControl: { compact: true },
    dragRotate: false,
    pitchWithRotate: false,
  });
  map.touchZoomRotate.disableRotation();
  map.on('dragstart', () => { following.value = false; });

  map.on('load', () => {
    repaint();
    // Start the credit collapsed to its (i) button so it doesn't cover the map.
    const credit = mapEl.value?.querySelector('.maplibregl-ctrl-attrib');
    credit?.classList.remove('maplibregl-compact-show');
    credit?.removeAttribute('open');
    map.addSource('nm-route', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'LineString', coordinates: [] } } });
    map.addLayer({
      id: 'nm-route',
      type: 'line',
      source: 'nm-route',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#3DE0C5', 'line-width': 5, 'line-dasharray': [0.2, 2.2] },
    });
    for (const key of POI_KEYS) {
      const poi = pois[key];
      const pill = el(`nm-poi nm-poi-${key}`, `<span>${poi.name}</span>`);
      pill.addEventListener('click', () => openPlace(key));
      new Marker({ element: pill, anchor: 'bottom' })
        .setLngLat([poi.longitude, poi.latitude])
        .addTo(map);
    }
    drawStops();
    drawPlayer();
  });
});

watch(() => stops.value.map(s => `${s.order.id}:${s.order.status}`).join(','), drawStops);
watch(() => [player.value.latitude, player.value.longitude, hasFix.value], () => { drawPlayer(); drawStops(); });

// Driving up to a place opens it, and driving off closes it, so nothing
// needs tapping at the wheel. Only on the change: closing the sheet while
// still there doesn't bounce it back open.
watch(hereKey, (now, before) => {
  if (now) sheet.value = now;
  else if (sheet.value === before) closeSheet();
});

onBeforeUnmount(() => {
  map?.remove();
  map = null;
});
</script>

<!-- Not scoped: map markers are created outside the template, so every class is nm- prefixed instead. -->
<style>
.nm-root { position: fixed; inset: 0; background: #05070D; color: #F2F5FA; font-family: 'Nunito Sans', system-ui, sans-serif; }
.nm-map { position: absolute; inset: 0; }
.nm-root .maplibregl-ctrl-attrib { background: rgba(11, 18, 32, 0.8); color: #9AA7BD; }
.nm-root .maplibregl-ctrl-attrib a { color: #9AA7BD; }
.nm-root .maplibregl-ctrl-bottom-right { bottom: calc(env(safe-area-inset-bottom, 0px) + 222px); }

.nm-top { position: absolute; top: calc(env(safe-area-inset-top, 0px) + 14px); left: 16px; right: 16px; display: flex; justify-content: space-between; align-items: center; pointer-events: none; }
.nm-chip { display: flex; align-items: center; gap: 8px; background: #0B1220; border: 2px solid #1C2A44; border-radius: 999px; padding: 10px 16px; font-family: 'Baloo 2', system-ui, sans-serif; font-weight: 700; font-size: 16px; line-height: 1; }
.nm-chip-dot { width: 10px; height: 10px; border-radius: 999px; }
.nm-on { background: #3DE0C5; box-shadow: 0 0 10px rgba(61, 224, 197, 0.7); }
.nm-off { background: #6E7F9C; }
.nm-start { pointer-events: auto; color: #F2F5FA; cursor: pointer; }
.nm-here { border-color: #FF8A3D; box-shadow: 0 0 22px rgba(255, 138, 61, 0.3); }
.nm-here .nm-next-kicker { color: #FFB27A; }
.nm-here .nm-next-sub { text-transform: none; }
.nm-cash { color: #FFC857; font-weight: 800; font-size: 18px; }

.nm-round { position: relative; width: 56px; height: 56px; border-radius: 999px; border: 2px solid #1C2A44; background: #0B1220; color: #F2F5FA; display: flex; align-items: center; justify-content: center; padding: 0; }
.nm-recenter { position: absolute; right: 16px; bottom: calc(env(safe-area-inset-bottom, 0px) + 262px); width: 48px; height: 48px; }
.nm-badge { position: absolute; top: -4px; right: -4px; min-width: 22px; height: 22px; border-radius: 999px; background: #3DE0C5; color: #04201B; font-size: 12px; font-weight: 800; display: flex; align-items: center; justify-content: center; }

.nm-next { position: absolute; left: 16px; right: 16px; bottom: calc(env(safe-area-inset-bottom, 0px) + 122px); background: #0B1220; border: 2px solid #1C2A44; border-radius: 24px; padding: 14px 16px; display: flex; align-items: center; gap: 14px; color: inherit; text-decoration: none; }
.nm-next-arrow { width: 52px; height: 52px; flex-shrink: 0; border-radius: 16px; background: #05201C; border: 2px solid #3DE0C5; color: #3DE0C5; display: flex; align-items: center; justify-content: center; }
.nm-next-arrow svg { transition: transform 0.4s ease; }
.nm-next-body { display: flex; flex-direction: column; gap: 2px; flex: 1 1 auto; min-width: 0; }
.nm-next-kicker { font-size: 12px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: #3DE0C5; }
.nm-next-address { font-family: 'Baloo 2', system-ui, sans-serif; font-weight: 800; font-size: 24px; line-height: 1.1; text-transform: capitalize; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nm-next-sub { font-size: 13px; font-weight: 700; color: #9AA7BD; text-transform: capitalize; }
.nm-next-empty .nm-next-address { font-size: 20px; text-transform: none; }
.nm-next-empty .nm-next-sub { text-transform: none; }
.nm-vip { font-size: 12px; font-weight: 800; letter-spacing: 0.08em; color: #FFC857; border: 2px solid #FFC857; border-radius: 999px; padding: 4px 10px; }

.nm-bottom { position: absolute; left: 0; right: 0; bottom: calc(env(safe-area-inset-bottom, 0px) + 24px); display: flex; justify-content: center; align-items: center; gap: 36px; }
.nm-signal { position: absolute; top: calc(env(safe-area-inset-top, 0px) + 72px); left: 16px; right: 16px; margin: 0; background: #1F1705; border: 2px solid #FFC857; color: #FFDB8A; border-radius: 16px; padding: 10px 14px; font-size: 14px; font-weight: 700; text-align: center; }
.nm-scrim { position: absolute; inset: 0; background: rgba(5, 7, 13, 0.78); }
.nm-menu { position: absolute; left: 24px; right: 24px; bottom: calc(env(safe-area-inset-bottom, 0px) + 136px); display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.nm-menu-item { display: flex; flex-direction: column; align-items: center; gap: 8px; color: #F2F5FA; text-decoration: none; }
.nm-menu-icon { width: 64px; height: 64px; border-radius: 999px; background: #0B1220; border: 2px solid #FF8A3D; color: #FFB27A; display: flex; align-items: center; justify-content: center; }
.nm-menu-label { font-family: 'Baloo 2', system-ui, sans-serif; font-weight: 700; font-size: 14px; line-height: 1.1; text-align: center; }
.nm-menu-item { background: none; border: 0; padding: 0; cursor: pointer; font: inherit; }
.nm-here { width: auto; text-align: left; font: inherit; cursor: pointer; }
.nm-poi { cursor: pointer; }

/* A place, opened over the map. */
.nm-sheet { position: fixed; inset: 0; z-index: 30; display: flex; flex-direction: column; background: #05070D; padding-top: env(safe-area-inset-top, 0px); }
.nm-sheet-body { flex: 1 1 auto; min-height: 0; position: relative; overflow: hidden; }
.nm-sheet-dock { height: 88px; flex-shrink: 0; display: flex; align-items: flex-start; justify-content: center; padding-top: 12px; border-top: 2px solid #1C2A44; background: #05070D; }
.nm-sheet-close { width: 56px; height: 56px; padding: 0; border-radius: 999px; display: flex; align-items: center; justify-content: center; background: #FF8A3D; color: #1A0E04; border: 3px solid #FFFFFF; box-shadow: 0 4px 0 #B3541A; cursor: pointer; }
.nm-sheet-close:active { transform: translateY(3px); box-shadow: 0 1px 0 #B3541A; }
/* Keyframes, not a held transform: once it lands nothing is transformed, so
   the place's own fixed action bar still pins to the screen. */
.nm-sheet-enter-active { animation: nm-sheet-up 0.28s cubic-bezier(0.2, 0.8, 0.2, 1); }
.nm-sheet-leave-active { animation: nm-sheet-up 0.2s ease-in reverse; }
@keyframes nm-sheet-up { from { transform: translateY(100%); } to { transform: translateY(0); } }
@media (prefers-reduced-motion: reduce) { .nm-sheet-enter-active, .nm-sheet-leave-active { animation: none; } }
.nm-menu-icon, .nm-main { position: relative; }
.nm-alert { position: absolute; top: -4px; right: -4px; width: 22px; height: 22px; border-radius: 999px; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800; line-height: 1; }
.nm-alert-main { top: -6px; right: -6px; width: 26px; height: 26px; }
.nm-alert-low { background: #FFC857; color: #1F1705; }
.nm-alert-out { background: #FF6B6B; color: #2A0606; }
.nm-menu-open .nm-next, .nm-menu-open .nm-recenter { visibility: hidden; }
.nm-main { padding: 0; cursor: pointer; width: 80px; height: 80px; border-radius: 999px; border: 4px solid #FFFFFF; background: #FF8A3D; color: #1A0E04; display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 0 #B3541A, 0 0 28px rgba(255, 138, 61, 0.4); transition: transform 0.1s ease, box-shadow 0.1s ease; }
.nm-main:active { transform: translateY(4px); box-shadow: 0 2px 0 #B3541A, 0 0 28px rgba(255, 138, 61, 0.4); }

.nm-player { width: 28px; height: 28px; border-radius: 999px; background: #FF8A3D; border: 4px solid #FFFFFF; box-shadow: 0 0 0 10px rgba(255, 138, 61, 0.18), 0 0 24px rgba(255, 138, 61, 0.5); }
.nm-pin { width: 48px; height: 48px; border-radius: 999px; display: flex; align-items: center; justify-content: center; font-family: 'Baloo 2', system-ui, sans-serif; font-weight: 800; font-size: 20px; line-height: 1; }
.nm-pin-next { border: 3px solid #3DE0C5; background: #05201C; color: #3DE0C5; box-shadow: 0 0 22px rgba(61, 224, 197, 0.45); }
.nm-pin-later { border: 2px dashed #6E7F9C; background: #0B1220; color: #B6C2D6; }
.nm-pin-vip { border: 3px solid #FFC857; background: #1F1705; color: #FFC857; box-shadow: 0 0 22px rgba(255, 200, 87, 0.45); }
.nm-poi span { display: block; background: #0B1220; border: 2px solid #FF8A3D; color: #FFB27A; border-radius: 999px; padding: 4px 10px; font-size: 12px; font-weight: 800; white-space: nowrap; }
.nm-poi-bank span { border-color: #FFC857; color: #FFC857; }
.nm-poi-depot span, .nm-poi-bakery span { border-color: #6E7F9C; color: #B6C2D6; }
</style>
