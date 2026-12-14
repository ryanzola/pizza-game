<template>
    <div class="min-h-[100dvh] w-full flex flex-col items-center justify-center relative overflow-hidden">
      <!-- Ambient Glow Background Effect -->
      <div class="absolute top-0 left-1/2 -translate-x-1/2 w-[120%] h-96 bg-gradient-to-b from-blue-900/20 to-transparent blur-3xl opacity-50 pointer-events-none rounded-b-full"></div>

      <div class="relative z-10 w-full max-w-sm px-6 py-8 flex flex-col items-center space-y-12">
        <div class="text-center flex flex-col items-center space-y-4">
          <div class="bg-gradient-to-br from-gray-800 to-black p-5 rounded-3xl shadow-2xl border border-gray-700/50 mb-2">
            <h1 class="text-6xl select-none leading-none">🥭</h1>
          </div>
          <h1 class="text-4xl font-extrabold text-white tracking-tighter drop-shadow-md">Deliver Pizza</h1>
          <p class="text-gray-400 text-base font-medium tracking-tight">Continue with Google to start delivering.<br>New here? The same button sets you up.</p>
        </div>
        
        <div class="w-full flex flex-col gap-4">
          <button 
            @click="signInWithGoogle"
            :disabled="signingIn"
            :aria-busy="signingIn"
            class="game-btn game-btn-ghost w-full text-lg py-4 px-6"
          >
            <span v-if="signingIn" class="w-5 h-5 shrink-0 border-2 border-current border-t-transparent rounded-full animate-spin" aria-hidden="true"></span>
            <img v-else class="w-6 h-6 shrink-0" src="../assets/google.svg" alt="">
            {{ signingIn ? 'Waiting for Google…' : 'Continue with Google' }}
          </button>
          
          <div v-if="error" role="alert" class="text-red-300 text-sm font-bold text-center mt-2 bg-red-900/20 p-3 rounded-xl border-2 border-red-900/50">
            {{ error }}
          </div>
        </div>
      </div>
    </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useStore } from 'vuex';
import { useRoute, useRouter } from 'vue-router';
import { auth } from '../firebase/init';
import { signInWithPopup, GoogleAuthProvider } from "firebase/auth";

const store = useStore();
const route = useRoute();
const router = useRouter();
const error = ref(null);
const signingIn = ref(false);

// Signed in (the store hears it from Firebase): go where they were headed.
// Only same-site paths are honoured.
watch(() => store.state.user, (user) => {
  if (!user) return;
  const target = route.query.redirect;
  router.replace(typeof target === 'string' && target.startsWith('/') && !target.startsWith('//') ? target : '/');
});

// Closing the window isn't an error worth reporting.
const SILENT = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'];
const MESSAGES = {
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.',
  'auth/network-request-failed': "Can't reach Google right now. Check your connection and try again.",
  'auth/unauthorized-domain': "Sign-in isn't set up for this address.",
  'auth/user-disabled': 'This account has been disabled.',
  'auth/too-many-requests': 'Too many attempts. Wait a minute, then try again.',
};

const signInWithGoogle = async () => {
  if (signingIn.value) return;
  const provider = new GoogleAuthProvider();
  // Always offer the account chooser, so a shared device never signs
  // someone into the previous player's account without asking.
  provider.setCustomParameters({ prompt: 'select_account' });

  error.value = null;
  signingIn.value = true;
  try {
    await signInWithPopup(auth, provider);
    // New players are signed up by the same step: the store creates their
    // profile on first sign-in.
  } catch (err) {
    console.error('Error during authentication:', err);
    if (!SILENT.includes(err.code)) error.value = MESSAGES[err.code] ?? "Couldn't sign you in. Please try again.";
  } finally {
    signingIn.value = false;
  }
};
</script>

<style scoped>
/* Scoped styles removed in favor of direct Tailwind utility classes */
</style>
