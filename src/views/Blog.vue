<template>
  <section class="section-shell blog-page">
    <section-intro
      eyebrow="Insights"
      title="Perspective on cyber risk, engineering strategy, and transformation."
      copy="This section can evolve into articles, briefings, and executive notes. For now, it frames the themes your audience should expect from your point of view."
      accent
    />

    <div class="blog-grid">
      <info-card
        v-for="post in posts"
        :key="post.title"
        class="blog-card"
        :eyebrow="post.eyebrow"
        :title="post.title"
        :body="post.body"
        :eyebrow-muted="true"
      />
    </div>

    <div class="panel blog-topics">
      <section-intro
        eyebrow="Working Themes"
        title="The writing will orbit practical engineering, security, and leadership judgment."
        :level="2"
      />
      <div class="blog-grid blog-grid--compact">
        <info-card
          v-for="topic in topics"
          :key="topic.eyebrow"
          :eyebrow="topic.eyebrow"
          :title="topic.title"
          :body="topic.body"
          :eyebrow-muted="true"
        />
      </div>
    </div>
  </section>
</template>

<script>
import InfoCard from '../components/InfoCard.vue';
import SectionIntro from '../components/SectionIntro.vue';
import { blogContent } from '../content/siteContent';

export default {
  name: 'BlogPage',
  components: {
    InfoCard,
    SectionIntro,
  },
  data() {
    return {
      ...blogContent,
    };
  },
};
</script>

<style lang="scss" scoped>
.blog-page {
  padding-top: 4rem;
  padding-bottom: 5rem;
}

.blog-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.5rem;
  margin-top: 2.5rem;
}

.blog-card {
  padding: 2rem;
}

.blog-topics {
  margin-top: 2rem;
  padding: 2rem;
}

.blog-grid--compact {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 2rem;
}

@media (max-width: 980px) {
  .blog-grid {
    grid-template-columns: 1fr;
  }
}
</style>
