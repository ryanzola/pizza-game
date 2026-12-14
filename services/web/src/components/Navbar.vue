<template>
  <!-- The dock. Every screen is a place you step into from the map, so the
       only navigation it needs is the way back out. Same 88px footprint the
       old tab bar had, so pinned action bars still sit flush on top of it. -->
  <nav aria-label="Screen navigation" class="dock">
    <button v-if="isNested" class="dock-side" aria-label="Back" @click="$router.back()">
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
    </button>
    <router-link to="/" class="dock-close" aria-label="Back to the map">
      <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </router-link>
  </nav>
</template>

<script>
export default {
  computed: {
    // Detail screens (a delivery, past deliveries) also get a step-back button.
    isNested() {
      return this.$route.path.split('/').filter(Boolean).length > 1;
    },
  },
}
</script>

<style lang="postcss" scoped>
.dock {
  @apply fixed left-0 right-0 bottom-0 h-[88px] flex items-start justify-center pt-3 bg-[#05070D] border-t-2 border-gray-800;
}

.dock-close {
  @apply w-14 h-14 rounded-full flex items-center justify-center;
  background: #FF8A3D;
  color: #1A0E04;
  border: 3px solid #FFFFFF;
  box-shadow: 0 4px 0 #B3541A;
  transition: transform 0.08s ease, box-shadow 0.08s ease;
}
.dock-close:active {
  transform: translateY(3px);
  box-shadow: 0 1px 0 #B3541A;
}

.dock-side {
  @apply absolute left-6 top-4 w-12 h-12 p-0 rounded-full flex items-center justify-center bg-gray-900 border-2 border-gray-800 text-gray-50;
}
</style>
