import { createApp } from 'vue'


import App from './App.vue'
import router from './router'
import store from './store/store'

import './index.css'
import './style.css'

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/service-worker.js').then(function (registration) {
    console.log('Service Worker registered with scope:', registration.scope);

    // Check for updates every 60 seconds
    setInterval(() => {
      registration.update();
    }, 60 * 1000);
  }).catch(function (error) {
    console.log('Service Worker registration failed:', error);
  });

  // Reload when a new service worker takes over
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });
}

import { onAuthStateChanged } from 'firebase/auth'
import { auth } from './firebase/init'

let app;

// Firebase Auth is the only authority on who is signed in. The first callback
// tells us whether a saved session exists, so the app mounts straight onto the
// right screen; it never waits on the network, and a failed profile read never
// signs anyone out (see the authChanged action).
onAuthStateChanged(auth, (user) => {
  store.dispatch('authChanged', user);

  if (!app) {
    app = createApp(App)
    app.use(router)
    app.use(store)
    app.mount('#app')
  }
})
