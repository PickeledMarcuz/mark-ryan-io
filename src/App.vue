<template>
  <div id="app" class="site-shell">
    <mrio-header
      :routes="routes"
      :current-path="currentPath"
      :theme="theme"
      @navigate="navigate"
      @toggle-theme="toggleTheme"
    />

    <main class="page-frame">
      <transition name="fade" mode="out-in">
        <component
          :is="currentView"
          :key="currentPath"
          @navigate="navigate"
        />
      </transition>
    </main>

    <mrio-footer @navigate="navigate" />
  </div>
</template>

<script>
import MrioFooter from './components/MrioFooter.vue';
import MrioHeader from './components/MrioHeader.vue';
import { routeMap, routes } from './routes';

export default {
  name: 'App',
  components: {
    MrioHeader,
    MrioFooter,
  },
  data() {
    return {
      currentPath: this.normalizePath(window.location.pathname),
      routes,
      theme: 'light',
    };
  },
  computed: {
    currentView() {
      const route = routeMap[this.currentPath];
      return (route && route.component) || routeMap['/'].component;
    },
    currentRoute() {
      return routeMap[this.currentPath] || routeMap['/'];
    },
  },
  mounted() {
    this.initializeTheme();
    this.updateDocumentMetadata();
    window.addEventListener('popstate', this.handlePopState);
  },
  beforeUnmount() {
    window.removeEventListener('popstate', this.handlePopState);
  },
  methods: {
    initializeTheme() {
      const savedTheme = window.localStorage.getItem('mrio-theme');
      const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

      this.theme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
      document.documentElement.setAttribute('data-theme', this.theme);
    },
    normalizePath(path) {
      const pathname = this.getPathname(path);

      if (!pathname || pathname === '') {
        return '/';
      }

      if (pathname.length > 1 && pathname.endsWith('/')) {
        return pathname.slice(0, -1);
      }

      return routeMap[pathname] ? pathname : '/';
    },
    getPathname(path) {
      return path.split('#')[0] || '/';
    },
    getHash(path) {
      const parts = path.split('#');
      return parts.length > 1 ? parts[1] : '';
    },
    handlePopState() {
      this.currentPath = this.normalizePath(window.location.pathname);
      this.updateDocumentMetadata();
    },
    navigate(path) {
      const nextPath = this.normalizePath(path);
      const nextHash = this.getHash(path);
      const nextUrl = nextHash ? `${nextPath}#${nextHash}` : nextPath;

      if (nextPath === this.currentPath) {
        this.scrollToTarget(nextHash);
        return;
      }

      window.history.pushState({}, '', nextUrl);
      this.currentPath = nextPath;
      this.updateDocumentMetadata();
      window.setTimeout(() => this.scrollToTarget(nextHash), 260);
    },
    scrollToTarget(hash) {
      if (!hash) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const target = document.getElementById(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    updateDocumentMetadata() {
      if (!this.currentRoute) {
        return;
      }

      document.title = this.currentRoute.title;
      this.setMetaAttribute('name', 'description', this.currentRoute.description);
      this.setMetaAttribute('property', 'og:title', this.currentRoute.title);
      this.setMetaAttribute('property', 'og:description', this.currentRoute.description);
      this.setMetaAttribute('property', 'og:url', `${window.location.origin}${this.currentRoute.path}`);
      this.setMetaAttribute('name', 'twitter:title', this.currentRoute.title);
      this.setMetaAttribute('name', 'twitter:description', this.currentRoute.description);
      this.setLinkAttribute('canonical', `${window.location.origin}${this.currentRoute.path}`);
    },
    setMetaAttribute(attributeName, attributeValue, content) {
      let tag = document.querySelector(`meta[${attributeName}="${attributeValue}"]`);

      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attributeName, attributeValue);
        document.head.appendChild(tag);
      }

      tag.setAttribute('content', content);
    },
    setLinkAttribute(rel, href) {
      let tag = document.querySelector(`link[rel="${rel}"]`);

      if (!tag) {
        tag = document.createElement('link');
        tag.setAttribute('rel', rel);
        document.head.appendChild(tag);
      }

      tag.setAttribute('href', href);
    },
    toggleTheme() {
      this.theme = this.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', this.theme);
      window.localStorage.setItem('mrio-theme', this.theme);
    },
  },
};
</script>

<style lang="scss">
#app {
  min-height: 100vh;
}

.site-shell {
  background:
    radial-gradient(circle at top left, var(--shell-glow-left), transparent 30%),
    radial-gradient(circle at top right, var(--shell-glow-right), transparent 24%),
    linear-gradient(180deg, var(--shell-top) 0%, var(--shell-top-secondary) 22%, var(--page-bg) 22%, var(--page-bg) 100%);
  color: var(--text);
}

.page-frame {
  position: relative;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 220ms ease, transform 220ms ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
</style>
