<template>
  <!-- The root must be the first node: a comment above it makes this a
       multi-root component in dev, which the parent <transition> can't swap. -->
  <div class="px-4 pt-6 space-y-4 flex flex-col flex-1 w-full" :class="selected.length > 0 || $store.state.debug_mode ? 'pb-32' : 'pb-6'">
    <!-- Extra bottom padding when the fixed action bar is shown so the last card can scroll clear of it. -->
    <p v-if="isGenerating" class="text-sm font-bold text-blue-400 animate-pulse">Generating orders…</p>
    <p v-else-if="pendingOrders.length > 0" class="text-sm font-bold text-gray-500">{{ pendingOrders.length }} available</p>

    <!-- Active Orders List -->
    <ul class="orders-list flex flex-col gap-3 flex-1">
      <Order v-for="order in pendingOrders" :key="order.id" :order="order" :selected="selected.includes(order.id)" @change="toggleOrderSelection" />
      
      <!-- Out of Stock State -->
      <div v-if="isOutOfStock && !isGenerating" class="flex flex-col items-center justify-center py-10 px-4 text-center bg-red-950/30 rounded-2xl border border-red-900/50 shadow-sm">
        <div class="w-16 h-16 bg-red-900/30 rounded-full flex items-center justify-center mb-3">
          <span class="text-3xl">⚠️</span>
        </div>
        <h3 class="text-lg font-bold text-red-400">Out of Stock</h3>
        <p class="text-sm text-gray-400 mt-1 max-w-[260px]">The pizzeria is out of ingredients. Visit the <span class="text-red-400 font-semibold">Restaurant Depot</span> to restock supplies.</p>
        <div v-if="depletedResources.length > 0" class="flex flex-wrap gap-1.5 mt-3 justify-center">
          <span v-for="r in depletedResources" :key="r" class="text-[10px] uppercase font-bold tracking-wider bg-red-900/40 text-red-400 px-2 py-0.5 rounded-md border border-red-800/30">{{ r.replace('_', ' ') }}</span>
        </div>
      </div>

      <!-- Empty State -->
      <div v-if="pendingOrders.length === 0 && !isGenerating && !isOutOfStock" class="flex flex-col items-center justify-center py-12 px-4 text-center bg-[#0B1220] rounded-2xl border-2 border-gray-800 shadow-sm">
        <div class="w-16 h-16 bg-[#131C2E] rounded-full flex items-center justify-center mb-3">
            <svg class="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>
        </div>
        <h3 class="text-lg font-bold text-white">No active orders</h3>
        <p class="text-sm text-gray-400 mt-1">Check back soon for more deliveries.</p>
      </div>

      <!-- Loading Skeleton -->
      <div v-if="isGenerating" class="flex flex-col gap-3">
        <div v-for="n in 6" :key="n" class="bg-[#0B1220] rounded-2xl border-2 border-gray-800 p-4 animate-pulse">
          <div class="flex gap-3 items-center">
            <div class="w-10 h-10 bg-[#131C2E] rounded-full shrink-0"></div>
            <div class="flex-1 space-y-2">
              <div class="h-4 bg-[#131C2E] rounded w-3/4"></div>
              <div class="h-3 bg-[#131C2E] rounded w-1/2"></div>
            </div>
          </div>
        </div>
      </div>
    </ul>

    <!-- Bottom Action Bar. Fixed just above the navbar (h-[88px]: pt-6 + 24px
         icons + pb-10) so it never rides behind the nav mid-scroll the way
         sticky did. Rendered only when it has content; otherwise it's an
         empty shelf covering the list. -->
    <div v-if="selected.length > 0 || $store.state.debug_mode" class="fixed bottom-[88px] left-0 right-0 z-40 bg-[#05070D]/90 backdrop-blur-xl border-t border-gray-800 pt-3 px-4 rounded-t-3xl">
      <div class="max-w-md mx-auto flex flex-col gap-2 pb-4">
        <!-- Debug Controls: only show in debug mode -->
        <div v-if="selected.length === 0 && $store.state.debug_mode" class="flex gap-2">
          <button class="action-btn game-btn game-btn-ghost flex-1" @click="generateBatch">Generate Orders</button>
          <button class="action-btn game-btn game-btn-danger flex-1" @click="clearQueuedOrders">Clear</button>
        </div>
        
        <button v-if="selected.length > 0" class="action-btn game-btn" @click="setDeliveries">
          <span class="text-lg mx-auto">Start Run · {{ selected.length }} {{ selected.length === 1 ? 'stop' : 'stops' }}</span>
          <ChevronDoubleRightIcon class="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 opacity-80" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useStore } from 'vuex';
import { useRouter } from 'vue-router';
import { ChevronDoubleRightIcon } from '@heroicons/vue/24/solid';
import { httpsCallable } from "firebase/functions";
import { functions } from '../../firebase/init';
import Order from "../../components/Order.vue";

const store = useStore();
const router = useRouter();

const props = defineProps({
  loading: Boolean
});
const emit = defineEmits(['update:loading']);

const selected = ref([]);
const isGenerating = ref(false);
const hasGeneratedThisVisit = ref(false);

const pendingOrders = computed(() => {
  return store.getters['orders/orders'].filter(order => !order.user_id && order.status !== 'delivered');
});

const isNearPizzeria = computed(() => store.getters['location/isNearPizzeria']);
const hasActiveSession = computed(() => {
  const session = store.state.session || {};
  return session.status === 'active' && !session.ended_at;
});

const isOutOfStock = computed(() => store.getters['inventory/isOutOfStock']);
const depletedResources = computed(() => store.getters['inventory/depletedResources']);
// The board as the server has it right now, not a copy left from an earlier visit.
const boardLoaded = computed(() => store.state.orders.queuedLoaded);


const generateBatch = async () => {
  if (isGenerating.value || isOutOfStock.value) return;
  isGenerating.value = true;
  hasGeneratedThisVisit.value = true;
  try {
    const generateOrderBatch = httpsCallable(functions, 'generateOrderBatch');
    const result = await generateOrderBatch();
    if (result.data && !result.data.success && result.data.reason === 'out_of_stock') {
      console.warn('Cannot generate orders — out of stock:', result.data.depleted);
    }
  } catch (error) {
    console.error('Error generating order batch:', error);
    hasGeneratedThisVisit.value = false; // Allow retry on error
  } finally {
    isGenerating.value = false;
  }
};

// Auto-generate orders on arrival (only with an active session), once we
// know the board is really empty. Keep this below everything it uses: it
// runs immediately, and this sheet mounts on arrival.
watch([isNearPizzeria, hasActiveSession, boardLoaded], async ([isNear, isActive, loaded]) => {
  if (isNear && isActive && loaded && !hasGeneratedThisVisit.value && pendingOrders.value.length === 0 && !isOutOfStock.value) {
    await generateBatch();
  }
  if (!isNear) {
    hasGeneratedThisVisit.value = false;
  }
}, { immediate: true });

const toggleOrderSelection = (id) => {
  const index = selected.value.findIndex(selectedId => selectedId === id);
  if (index > -1) {
    selected.value.splice(index, 1);
  } else {
    selected.value.push(id);
  }
};

const setDeliveries = async () => {
  if (selected.value.length === 0) return;
  try {
    emit('update:loading', true);
    await store.dispatch('orders/attachUserToOrders', selected.value);
    // Clean up all non-selected orders (other drivers took them)
    await store.dispatch('orders/clearUnselectedOrders');
    router.push('/deliveries');
  } catch (error) {
    console.error('Error attaching user to orders:', error);
  } finally {
    emit('update:loading', false);
  }
};

const clearQueuedOrders = () => {
  store.dispatch('orders/clearUnselectedOrders');
};
</script>

<style lang="postcss" scoped>
.action-btn {
  @apply 
    relative 
    flex items-center justify-center
    w-full
    py-2.5
    rounded-xl
    transition-all duration-200
    active:scale-[0.97]
    active:opacity-80
    focus:outline-none
    select-none;
}
</style>
