<template>
  <header class="site-header">
    <div class="section-shell site-header__inner">
      <a
        class="site-header__brand"
        href="/"
        @click="handleNavigate($event, '/')"
      >
        <span class="brand-mark">
          <img
            class="brand-mark__image"
            src="../assets/logo.png"
            alt="Mark Ryan logo"
          />
        </span>
        <span>
          <span class="brand-kicker">
            Mark Ryan
          </span>
          <span class="brand-subtitle">
            Cybersecurity, Engineering, Advisory
          </span>
        </span>
      </a>

      <nav class="site-header__nav site-header__nav--desktop">
        <a
          v-for="route in routes"
          :key="route.path"
          :href="route.path"
          :class="[
            'nav-button',
            currentPath === route.path ? 'nav-button--active' : 'nav-button--default',
          ]"
          @click="handleNavigate($event, route.path)"
        >
          {{ route.label }}
        </a>
      </nav>

      <div class="site-header__actions">
        <theme-toggle :current-theme="theme" @toggle="$emit('toggle-theme')" />
        <a
          class="site-header__cta"
          href="/contact#book-intro"
          @click="handleNavigate($event, '/contact#book-intro')"
        >
          Book a conversation
        </a>
      </div>
    </div>

    <nav class="site-header__nav site-header__nav--mobile">
      <div class="section-shell site-header__nav-list">
        <a
          v-for="route in routes"
          :key="route.path"
          :href="route.path"
          :class="[
            'nav-button',
            currentPath === route.path ? 'nav-button--active' : 'nav-button--mobile',
          ]"
          @click="handleNavigate($event, route.path)"
        >
          {{ route.label }}
        </a>
      </div>
    </nav>
  </header>
</template>

<script>
import ThemeToggle from './ThemeToggle.vue';

export default {
  name: 'MrioHeader',
  components: {
    ThemeToggle,
  },
  props: {
    currentPath: {
      type: String,
      required: true,
    },
    theme: {
      type: String,
      required: true,
    },
    routes: {
      type: Array,
      required: true,
    },
  },
  emits: ['navigate', 'toggle-theme'],
  methods: {
    handleNavigate(event, path) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
        return;
      }

      event.preventDefault();
      this.$emit('navigate', path);
    },
  },
};
</script>

<style scoped lang="scss">
.site-header {
  position: sticky;
  top: 1rem;
  z-index: 30;
  background: transparent;
  padding-top: 1rem;
}

.site-header__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  padding: 0.7rem 0.75rem;
  border: 1px solid var(--header-border);
  border-radius: 999px;
  background: var(--header-bg);
  box-shadow: var(--floating-shadow-soft);
  backdrop-filter: blur(22px);
}

.site-header__brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  border: 0;
  background: transparent;
  color: var(--header-brand);
  text-align: left;
  cursor: pointer;
  text-decoration: none;
  padding-left: 0.35rem;
}

.site-header__brand:hover {
  color: var(--header-brand-hover);
}

.brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 999px;
  background: var(--brand-mark-bg);
  border: 1px solid var(--brand-mark-border);
  box-shadow: 0 0 30px var(--brand-mark-shadow);
}

.brand-mark__image {
  width: 2rem;
  height: 2rem;
  border-radius: 999px;
  object-fit: contain;
}

.brand-kicker {
  display: block;
  color: var(--brand-blue);
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.28em;
}

.brand-subtitle {
  display: block;
  margin-top: 0.15rem;
  color: var(--header-subtitle);
  font-size: 0.95rem;
}

.site-header__nav {
  display: flex;
}

.site-header__nav--desktop {
  align-items: center;
  gap: 0.5rem;
}

.site-header__actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.site-header__nav--mobile {
  display: none;
  border-top: 0;
  margin-top: 0.75rem;
}

.site-header__nav-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.55rem;
  border: 1px solid var(--header-border);
  border-radius: 999px;
  background: var(--header-bg);
  box-shadow: var(--floating-shadow-soft);
  backdrop-filter: blur(22px);
}

.nav-button {
  padding: 0.65rem 1rem;
  border-radius: 999px;
  font-size: 0.95rem;
  font-weight: 600;
  transition: all 160ms ease;
  text-decoration: none;
}

.nav-button--active {
  background: var(--brand-blue);
  color: #111827;
}

.nav-button--default {
  color: var(--header-link);
}

.nav-button--default:hover {
  background: var(--header-link-hover-bg);
  color: var(--header-link-hover-text);
}

.nav-button--mobile {
  background: var(--header-link-hover-bg);
  color: var(--header-link);
}

.site-header__cta {
  padding: 0.8rem 1.3rem;
  border-radius: 999px;
  border: 1px solid var(--header-cta-border);
  background: transparent;
  color: var(--header-cta-text);
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
  text-decoration: none;
  transition: all 160ms ease;
}

.site-header__cta:hover {
  background: var(--header-cta-hover-bg);
  color: var(--header-cta-hover-text);
}

@media (max-width: 900px) {
  .site-header__nav--desktop {
    display: none;
  }

  .site-header__nav--mobile {
    display: block;
  }

  .site-header__inner {
    flex-wrap: wrap;
    border-radius: 28px;
  }
}

@media (max-width: 640px) {
  .site-header {
    top: 0.5rem;
    padding-top: 0.5rem;
  }

  .site-header__inner {
    align-items: flex-start;
  }

  .site-header__actions {
    width: 100%;
    justify-content: space-between;
  }

  .brand-subtitle {
    font-size: 0.82rem;
  }
}
</style>
