<template>
  <div class="site-shell">
    <a class="skip-link" href="#main-content">Skip to content</a>
    <mrio-header
      :routes="routes"
      :current-path="currentPath"
      :theme="theme"
      @toggle-theme="toggleTheme"
    />
    <main id="main-content" class="page-frame" tabindex="-1">
      <component :is="currentView" />
    </main>
    <mrio-footer />
  </div>
</template>

<script>
import MrioFooter from './components/MrioFooter.vue';
import MrioHeader from './components/MrioHeader.vue';
import NotFound from './views/NotFound.vue';
import { routeMap, routes } from './routes';

export default {
  components: { MrioHeader, MrioFooter },
  props: { path: { type: String, default: '/' } },
  data: () => ({ routes, theme: 'light' }),
  computed: {
    currentPath() {
      return this.path.replace(/\/+$/, '') || '/';
    },
    currentView() {
      return routeMap[this.currentPath]?.component || NotFound;
    },
  },
  mounted() {
    this.theme =
      document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  },
  methods: {
    toggleTheme() {
      this.theme = this.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = this.theme;
      try {
        window.localStorage.setItem('mrio-theme', this.theme);
      } catch {
        /* Storage is optional. */
      }
    },
  },
};
</script>

<style>
#app {
  min-height: 100vh;
}
.site-shell {
  background:
    radial-gradient(
      circle at top left,
      var(--shell-glow-left),
      transparent 30%
    ),
    radial-gradient(
      circle at top right,
      var(--shell-glow-right),
      transparent 24%
    ),
    linear-gradient(
      180deg,
      var(--shell-top) 0%,
      var(--shell-top-secondary) 22%,
      var(--page-bg) 22%,
      var(--page-bg) 100%
    );
  color: var(--text);
}
.page-frame {
  position: relative;
}
</style>
