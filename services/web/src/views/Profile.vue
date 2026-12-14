<template>
  <div class="bg-[#05070D] h-full flex flex-col text-white">
    <!-- Header -->
    <div class="px-4 pt-6 pb-2 shrink-0">
      <h1 class="text-2xl font-bold tracking-tight">Profile</h1>
    </div>

    <!-- Scrollable content -->
    <div class="flex-1 overflow-y-auto px-4 pb-6 pt-2 space-y-4">

      <!-- Identity card -->
      <section class="bg-[#0B1220] rounded-3xl p-5 border-2 border-gray-800 shadow-sm">
        <div class="flex items-center gap-4">
          <div class="h-16 w-16 rounded-full bg-[#131C2E] border border-gray-700 shrink-0 overflow-hidden flex items-center justify-center text-3xl">
            <img v-if="userPhoto" :src="userPhoto" alt="Profile avatar" class="h-full w-full object-cover">
            <span v-else>🧑‍🍳</span>
          </div>
          <div class="flex flex-col min-w-0">
            <h2 class="text-xl font-bold tracking-tight text-white truncate">{{ userName || 'Driver' }}</h2>
            <p class="text-sm text-gray-400 truncate">{{ userEmail }}</p>
            <span class="mt-2 self-start inline-flex items-center px-2.5 py-1 rounded-md text-xs font-extrabold bg-blue-500 text-blue-950">
              Level {{ level }}
            </span>
          </div>
        </div>
      </section>

      <!-- Lifetime stats -->
      <section>
        <h2 class="text-base font-bold text-gray-300 uppercase tracking-wider mb-3">Lifetime Stats</h2>
        <div class="grid grid-cols-2 gap-3">
          <div v-for="stat in stats" :key="stat.label" class="bg-[#0B1220] rounded-2xl p-4 border-2 border-gray-800 shadow-sm">
            <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">{{ stat.label }}</p>
            <p class="text-2xl font-extrabold tracking-tight" :class="stat.color">
              <span v-if="stat.prefix" class="text-base text-gray-500 font-bold">{{ stat.prefix }}</span>{{ stat.value }}<span v-if="stat.suffix" class="text-base text-gray-500 font-bold ml-1">{{ stat.suffix }}</span>
            </p>
          </div>
        </div>
      </section>

      <!-- Achievements -->
      <section>
        <div class="flex justify-between items-end mb-3">
          <h2 class="text-base font-bold text-gray-300 uppercase tracking-wider">Achievements</h2>
          <span class="text-xs font-bold text-gray-400 bg-gray-800 px-2.5 py-1 rounded-full">
            {{ unlockedCount }} / {{ ACHIEVEMENT_CATALOG.length }}
          </span>
        </div>
        <ul class="flex flex-col gap-3">
          <li
            v-for="ach in mappedAchievements"
            :key="ach.id"
            class="bg-[#0B1220] rounded-2xl p-4 border shadow-sm flex items-center gap-4 transition-colors"
            :class="ach.unlocked ? 'border-blue-500/40' : 'border-gray-800 opacity-60'"
          >
            <div
              class="shrink-0 h-12 w-12 rounded-xl flex items-center justify-center text-2xl border"
              :class="ach.unlocked ? 'bg-blue-500/20 border-blue-500/30' : 'bg-[#131C2E] border-gray-700 grayscale'"
            >
              {{ ach.icon }}
            </div>
            <div class="flex-1 min-w-0">
              <h3 class="font-bold leading-tight" :class="ach.unlocked ? 'text-white' : 'text-gray-300'">{{ ach.title }}</h3>
              <p class="text-sm mt-0.5 leading-snug" :class="ach.unlocked ? 'text-gray-400' : 'text-gray-500'">{{ ach.description }}</p>
              <p v-if="ach.unlocked && ach.unlocked_at" class="text-[10px] uppercase tracking-wider text-blue-400 mt-1.5 font-bold">
                Unlocked {{ formatDate(ach.unlocked_at) }}
              </p>
            </div>
            <svg v-if="ach.unlocked" class="w-5 h-5 text-blue-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path></svg>
          </li>
        </ul>
      </section>

      <!-- Settings -->
      <section class="bg-[#0B1220] rounded-3xl p-5 border-2 border-gray-800 shadow-sm flex flex-col gap-5">
        <div class="flex items-center justify-between">
          <div class="flex flex-col">
            <h2 class="text-lg font-bold text-white tracking-tight leading-tight">Developer Mode</h2>
            <p class="text-gray-400 text-sm mt-1">Test features from the couch.</p>
          </div>
          <label for="debug" class="cursor-pointer relative inline-flex items-center shrink-0">
            <input
              class="sr-only peer"
              type="checkbox"
              id="debug"
              name="debug"
              :checked="$store.state.debug_mode"
              @change="toggleDebugMode"
            >
            <div class="w-14 h-8 bg-gray-700 border border-gray-600 rounded-full peer transition-colors peer-checked:bg-blue-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-7 after:w-7 after:transition-all peer-checked:after:translate-x-6"></div>
          </label>
        </div>

        <div class="w-full h-[1px] bg-gray-800"></div>

        <!-- Push alerts: asked for here, on a tap, never on sign-in. -->
        <div v-if="alerts !== 'unsupported'" class="flex items-center justify-between gap-4">
          <div class="flex flex-col">
            <h2 class="text-lg font-bold text-white tracking-tight leading-tight">Alerts</h2>
            <p class="text-gray-400 text-sm mt-1">{{ alertsHint }}</p>
          </div>
          <button v-if="alerts === 'default'" class="game-btn game-btn-go shrink-0 px-4 py-2 text-sm" @click="enableAlerts">Turn on</button>
          <span v-else class="shrink-0 text-xs font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md" :class="alerts === 'granted' ? 'bg-blue-500 text-blue-950' : 'bg-gray-800 text-gray-400'">{{ alerts === 'granted' ? 'On' : 'Blocked' }}</span>
        </div>

        <div class="w-full h-[1px] bg-gray-800"></div>

        <button class="game-btn game-btn-danger w-full text-lg py-3" @click="logOut">
          Log Out
        </button>
        <p class="text-center text-xs text-gray-600">v{{ version }}</p>
      </section>

    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useStore } from 'vuex';
import achievementsData from '../../../../functions/data/achievements.json';

const store = useStore();

// Shared with functions/index.js, which awards them server-side.
const ACHIEVEMENT_CATALOG = achievementsData.achievements;

const userName = computed(() => {
  const user = store.getters.user;
  return user?.name || user?.displayName || user?.email?.split('@')[0] || 'Driver';
});

const userPhoto = computed(() => {
  const user = store.getters.user;
  return user?.picture || user?.photoURL || null;
});

const userEmail = computed(() => store.getters.user?.email || '');
const version = computed(() => store.state.version);

const lifetimeStats = computed(() => store.getters['achievements/lifetime_stats'] || {});
const level = computed(() => Math.max(1, Math.floor((lifetimeStats.value.total_deliveries || 0) / 10)));

const stats = computed(() => [
  { label: 'Total Deliveries', value: lifetimeStats.value.total_deliveries || 0, color: 'text-white' },
  { label: 'Distance Covered', value: Math.round(lifetimeStats.value.total_distance_km || 0), suffix: 'km', color: 'text-white' },
  { label: 'Unique Streets', value: (lifetimeStats.value.unique_streets || []).length, color: 'text-white' },
  { label: 'Total Tips', value: (lifetimeStats.value.total_tips || 0).toFixed(2), prefix: '$', color: 'text-green-400' },
]);
const unlockedAchievements = computed(() => store.getters['achievements/unlocked_achievements'] || []);

const unlockedCount = computed(() => unlockedAchievements.value.length);

const mappedAchievements = computed(() => {
  return ACHIEVEMENT_CATALOG.map(catItem => {
    const unlockedData = unlockedAchievements.value.find(u => u.id === catItem.id);
    return {
      ...catItem,
      unlocked: !!unlockedData,
      unlocked_at: unlockedData ? unlockedData.unlocked_at : null
    };
  });
});

const formatDate = (timestamp) => {
  if (!timestamp) return '';
  // Handle Firestore timestamp
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};


const toggleDebugMode = () => {
  store.commit('TOGGLE_DEBUG_MODE');
};

// 'default' | 'granted' | 'denied' | 'unsupported'
const alerts = ref('Notification' in window ? Notification.permission : 'unsupported');
const alertsHint = computed(() => ({
  granted: 'Push alerts are on for this device.',
  denied: "Blocked in this browser's settings.",
}[alerts.value] ?? 'Get a push when something needs you.'));
const enableAlerts = async () => {
  alerts.value = await store.dispatch('initializeMessaging', { prompt: true });
};

// The app shell sends signed-out players to the sign-in screen.
const logOut = async () => {
  try {
    await store.dispatch('logOut');
  } catch (error) {
    console.error('Logout failed', error);
  }
};

</script>
