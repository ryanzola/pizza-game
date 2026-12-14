<template>
  <div class="depot-container h-full w-full flex flex-col pt-6 pb-6 px-4">
    <div class="flex justify-between items-end mb-6">
      <h1 class="text-3xl text-white">Restaurant Depot</h1>
      <p class="text-sm font-bold text-gray-400 tracking-widest uppercase">Restock</p>
    </div>

    <!-- Loading State -->
    <div v-if="!inventory" class="flex-1 flex items-center justify-center">
      <div class="animate-pulse text-gray-400 font-bold text-sm">Loading Inventory…</div>
    </div>

    <!-- Inventory Items -->
    <div v-else class="flex-1 flex flex-col gap-3 overflow-y-auto pb-4">
      <div 
        v-for="item in depotResources" 
        :key="item.key"
        @click="toggleCart(item.key)"
        :class="[
          'resource-card p-5 border-2 rounded-3xl relative cursor-pointer transition-all duration-200 active:scale-[0.98]',
          isInCart(item.key) ? 'border-[#FF8A3D] bg-[#1F1208] shadow-[0_0_18px_rgba(255,138,61,0.25)]' : 'border-gray-800 bg-gray-900',
          item.data.current >= item.data.max ? 'opacity-40 pointer-events-none' : ''
        ]"
      >
        <!-- Background watermark (clipped by its own container) -->
        <div class="absolute inset-0 overflow-hidden pointer-events-none rounded-3xl">
          <div class="absolute -right-2 -bottom-3 text-5xl font-black text-white/[0.03] uppercase italic select-none leading-none">{{ item.label }}</div>
        </div>

        <!-- Header: emoji + name -->
        <div class="flex justify-between items-center mb-3">
          <div class="flex items-center gap-2.5">
            <span class="text-xl">{{ item.icon }}</span>
            <h3 class="text-lg text-gray-50">{{ item.label }}</h3>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span v-if="isInCart(item.key)" class="bg-[#FF8A3D] text-[#1A0E04] text-[11px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full">In cart</span>
            <span class="font-display text-base font-extrabold" :class="getDeficitCost(item) > 0 ? 'text-[#FFC857]' : 'text-gray-400'">
              {{ getDeficitCost(item) > 0 ? `$${getDeficitCost(item).toFixed(2)}` : 'Full' }}
            </span>
          </div>
        </div>

        <!-- Stock Bar -->
        <div class="w-full h-3 bg-gray-800 rounded-full overflow-hidden mb-2">
          <div 
            class="h-full rounded-full transition-all duration-500"
            :class="getStockBarColor(item)"
            :style="{ width: getStockPercent(item) + '%' }"
          ></div>
        </div>

        <!-- Stats row -->
        <div class="flex justify-between">
          <p class="text-gray-400 text-xs font-bold">{{ item.data.current }} / {{ item.data.max }} {{ item.unit }}</p>
          <p v-if="getDeficit(item) > 0" class="text-[#FFC857] text-xs font-bold">Need {{ getDeficit(item) }}</p>
        </div>
      </div>
    </div>

    <!-- Bottom Action Bar -->
    <div class="sticky mt-auto bottom-0 left-0 right-0 z-40 bg-[#05070D]/95 backdrop-blur-xl border-t-2 border-gray-800 pb-safe pt-4 px-4 rounded-t-3xl -mx-4">
      <div class="max-w-md mx-auto pb-4">
        <!-- Cart Summary -->
        <div class="flex justify-between items-center mb-3 text-sm">
          <div class="text-gray-400">
            <span class="uppercase tracking-wider text-xs font-bold">Cart</span>
            <span class="ml-2 text-white font-bold">{{ cart.length }} {{ cart.length === 1 ? 'item' : 'items' }}</span>
          </div>
          <div class="text-gray-400">
            <span class="uppercase tracking-wider text-xs font-bold">Balance</span>
            <span class="ml-2 font-bold" :class="canAfford ? 'text-green-400' : 'text-red-400'">${{ pizzeriaBalance.toFixed(2) }}</span>
          </div>
        </div>

        <!-- Total Cost -->
        <div v-if="cart.length > 0" class="flex justify-between items-center mb-4 px-4 py-3 bg-gray-900 border-2 border-gray-800 rounded-2xl">
          <span class="text-gray-50 font-display font-extrabold">Total</span>
          <span class="text-[#FFC857] font-display font-extrabold text-xl">${{ totalCartCost.toFixed(2) }}</span>
        </div>

        <button 
          class="game-btn w-full h-[60px] !justify-between px-6"
          :disabled="cart.length === 0 || !canAfford || isRestocking"
          @click="purchaseSupply"
        >
          <span class="text-lg">
            {{ isRestocking ? 'Restocking…' : cart.length === 0 ? 'Select Items' : 'Purchase Supply' }}
          </span>
          <svg v-if="!isRestocking" aria-hidden="true" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
          <div v-else class="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
        </button>

        <p v-if="!canAfford && cart.length > 0" class="text-red-400 text-xs font-bold text-center mt-3">Not enough in the pizzeria balance</p>
      </div>
    </div>

    <!-- Success Overlay -->
    <transition name="flash">
      <div v-if="showSuccess" class="fixed inset-0 z-[200] flex items-center justify-center bg-[#05070D]/80 backdrop-blur-sm" @click="showSuccess = false">
        <div class="bg-gray-900 border-2 border-[#FF8A3D] rounded-3xl p-8 shadow-[0_0_28px_rgba(255,138,61,0.35)] text-center">
          <span class="text-5xl block mb-3">📦</span>
          <h2 class="text-2xl text-white mb-1">Restocked!</h2>
          <p class="text-sm font-bold text-gray-400">Inventory replenished</p>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useStore } from 'vuex';
import { doc } from 'firebase/firestore';
import { useDocument } from 'vuefire';
import { db } from '../../firebase/init.js';

const store = useStore();

const DEPOT_RESOURCES = {
  dough:     { label: 'Dough',     icon: '🍕', unit: 'batches', costPerUnit: 1.50 },
  cheese:    { label: 'Cheese',    icon: '🧀', unit: 'lbs',     costPerUnit: 1.50 },
  proteins:  { label: 'Proteins',  icon: '🍗', unit: 'lbs',     costPerUnit: 3.00 },
  produce:   { label: 'Produce',   icon: '🥬', unit: 'crates',  costPerUnit: 1.40 },
  pasta:     { label: 'Pasta',     icon: '🍝', unit: 'boxes',   costPerUnit: 1.50 },
  fry_oil:   { label: 'Fry Oil',   icon: '🛢️', unit: 'gallons', costPerUnit: 1.67 },
  beverages: { label: 'Beverages', icon: '🥤', unit: 'cases',   costPerUnit: 1.00 },
  desserts:  { label: 'Desserts',  icon: '🍰', unit: 'trays',   costPerUnit: 2.00 },
};

const cart = ref([]);
const showSuccess = ref(false);

const inventory = computed(() => store.getters['inventory/inventory']);
const isRestocking = computed(() => store.getters['inventory/isRestocking']);

// Real-time pizzeria finances
const { data: finances } = useDocument(doc(db, 'pizzeria', 'finances'));
const pizzeriaBalance = computed(() => finances.value?.bank_balance ?? 0);

// Build depot resource list from live inventory
const depotResources = computed(() => {
  if (!inventory.value) return [];
  return Object.entries(DEPOT_RESOURCES).map(([key, meta]) => ({
    key,
    ...meta,
    data: inventory.value[key] || { current: 0, max: 50 },
  }));
});

const isInCart = (key) => cart.value.includes(key);

const toggleCart = (key) => {
  const resource = depotResources.value.find(r => r.key === key);
  if (resource && resource.data.current >= resource.data.max) return;
  
  const idx = cart.value.indexOf(key);
  if (idx > -1) {
    cart.value.splice(idx, 1);
  } else {
    cart.value.push(key);
  }
};

const getDeficit = (item) => Math.max(0, item.data.max - item.data.current);
const getDeficitCost = (item) => getDeficit(item) * (DEPOT_RESOURCES[item.key]?.costPerUnit || 0);
const getStockPercent = (item) => item.data.max > 0 ? (item.data.current / item.data.max) * 100 : 0;
const getStockBarColor = (item) => {
  const pct = getStockPercent(item);
  if (pct <= 20) return 'bg-red-500';
  if (pct <= 50) return 'bg-yellow-500';
  return 'bg-green-500';
};

const totalCartCost = computed(() => {
  return cart.value.reduce((total, key) => {
    const resource = depotResources.value.find(r => r.key === key);
    return total + (resource ? getDeficitCost(resource) : 0);
  }, 0);
});

const canAfford = computed(() => pizzeriaBalance.value >= totalCartCost.value);

const purchaseSupply = async () => {
  if (cart.value.length === 0 || !canAfford.value) return;
  try {
    const items = cart.value.map(key => ({
      resource: key,
      quantity: getDeficit(depotResources.value.find(r => r.key === key)),
    }));
    await store.dispatch('inventory/restockItems', { items, source: 'depot' });
    cart.value = [];
    showSuccess.value = true;
    setTimeout(() => { showSuccess.value = false; }, 2000);
  } catch (error) {
    console.error('Restock failed:', error);
  }
};
</script>

<style lang="postcss" scoped>
.depot-container {
  /* Faint dot grid: the warehouse floor, in the game's navy. */
  background-color: #05070D;
  background-image: radial-gradient(#131C2E 1px, transparent 1px);
  background-size: 20px 20px;
}

.pb-safe {
  padding-bottom: env(safe-area-inset-bottom, 1rem);
}

.flash-enter-active {
  animation: flash-in 0.3s ease-out;
}
.flash-leave-active {
  animation: flash-out 0.3s ease-in;
}
@keyframes flash-in {
  from { opacity: 0; transform: scale(0.8); }
  to { opacity: 1; transform: scale(1); }
}
@keyframes flash-out {
  from { opacity: 1; transform: scale(1); }
  to { opacity: 0; transform: scale(1.05); }
}
</style>
