<template>
  <section class="section-shell contact-page">
    <div class="contact-grid">
      <div class="panel-dark contact-intro text-left">
        <section-intro
          eyebrow="Contact"
          title="Start with the problem, not the pitch."
          copy="If you are working through cyber risk, delivery issues, architecture decisions, or a broader transformation challenge, this site should make it clear where I fit."
        />
        <p class="contact-kicker">
          Available for advisory, interim leadership, and targeted technical engagements.
        </p>
      </div>

      <div class="panel contact-panel text-left">
        <h2 id="book-intro" class="contact-panel__title text-gray-900">Book a 1-hour intro</h2>
        <p class="contact-panel__copy">
          Pick a preferred time and share a little context. The site sends Mark a private calendar
          request without publishing an email address on the page.
        </p>

        <form class="contact-form" @submit.prevent="submitBooking">
          <label>
            <span>Name</span>
            <input v-model="bookingForm.name" type="text" name="booking-name" autocomplete="name" required />
          </label>
          <label>
            <span>Your email</span>
            <input v-model="bookingForm.email" type="email" name="booking-email" autocomplete="email" required />
          </label>
          <label>
            <span>Preferred time</span>
            <input v-model="bookingForm.requestedAt" type="datetime-local" name="booking-time" required />
          </label>
          <label>
            <span>Context</span>
            <textarea
              v-model="bookingForm.message"
              name="booking-message"
              rows="4"
              placeholder="What would be useful to discuss?"
            />
          </label>
          <button class="primary-button" type="submit" :disabled="bookingStatus === 'sending'">
            {{ bookingStatus === 'sending' ? 'Sending request...' : 'Book an intro' }}
          </button>
          <p v-if="bookingMessage" :class="['form-status', bookingStatus === 'error' ? 'form-status--error' : '']">
            {{ bookingMessage }}
          </p>
        </form>
      </div>
    </div>

    <div class="contact-grid contact-grid--lower">
      <div class="panel contact-message text-left">
        <h2 class="contact-panel__title text-gray-900">Send a private message</h2>
        <p class="contact-panel__copy">
          This form sends through the backend, so your destination email stays private.
        </p>

        <form class="contact-form" @submit.prevent="submitContact">
          <label>
            <span>Name</span>
            <input v-model="contactForm.name" type="text" name="contact-name" autocomplete="name" required />
          </label>
          <label>
            <span>Your email</span>
            <input v-model="contactForm.email" type="email" name="contact-email" autocomplete="email" required />
          </label>
          <label>
            <span>Message</span>
            <textarea v-model="contactForm.message" name="contact-message" rows="5" required />
          </label>
          <button class="secondary-button" type="submit" :disabled="contactStatus === 'sending'">
            {{ contactStatus === 'sending' ? 'Sending message...' : 'Email Mark' }}
          </button>
          <p v-if="contactMessage" :class="['form-status', contactStatus === 'error' ? 'form-status--error' : '']">
            {{ contactMessage }}
          </p>
        </form>
      </div>

      <div class="panel contact-models text-left">
        <section-intro
          eyebrow="Good Reasons To Reach Out"
          title="Use the site as a starting point when you need judgment, technical depth, or momentum."
          :level="2"
        />
        <ul class="contact-models__list">
          <li v-for="model in engagementModels" :key="model">{{ model }}</li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script>
import SectionIntro from '../components/SectionIntro.vue';
import { contactContent } from '../content/siteContent';

export default {
  name: 'ContactPage',
  components: {
    SectionIntro,
  },
  data() {
    return {
      ...contactContent,
      bookingForm: {
        name: '',
        email: '',
        requestedAt: '',
        message: '',
      },
      bookingMessage: '',
      bookingStatus: 'idle',
      contactForm: {
        name: '',
        email: '',
        message: '',
      },
      contactMessage: '',
      contactStatus: 'idle',
    };
  },
  methods: {
    async submitBooking() {
      await this.submitForm({
        endpoint: '/api/booking',
        form: {
          ...this.bookingForm,
          requestedAt: new Date(this.bookingForm.requestedAt).toISOString(),
        },
        statusKey: 'bookingStatus',
        messageKey: 'bookingMessage',
        successMessage: 'Intro request sent. Mark will receive a one-hour calendar request.',
        resetForm: () => {
          this.bookingForm.requestedAt = '';
          this.bookingForm.message = '';
        },
      });
    },
    async submitContact() {
      await this.submitForm({
        endpoint: '/api/contact',
        form: this.contactForm,
        statusKey: 'contactStatus',
        messageKey: 'contactMessage',
        successMessage: 'Message sent privately. Mark will receive it without exposing his email here.',
        resetForm: () => {
          this.contactForm.message = '';
        },
      });
    },
    async submitForm({ endpoint, form, statusKey, messageKey, successMessage, resetForm }) {
      this[statusKey] = 'sending';
      this[messageKey] = '';

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(form),
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || 'Something went wrong.');
        }

        this[statusKey] = 'sent';
        this[messageKey] = successMessage;
        resetForm();
      } catch (error) {
        this[statusKey] = 'error';
        this[messageKey] = error.message;
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.contact-page {
  padding-top: 4rem;
  padding-bottom: 5rem;
}

.contact-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2rem;
}

.contact-intro,
.contact-panel {
  padding: 2rem;
}

.contact-kicker,
.contact-note__label {
  display: block;
  margin-top: 1.5rem;
  color: #bfdbfe;
  font-size: 0.9rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.18em;
}

.contact-panel__title {
  font-size: 1.7rem;
}

.contact-panel__copy {
  margin-top: 1rem;
  color: var(--text-muted);
  line-height: 1.8;
}

.contact-grid--lower {
  margin-top: 2rem;
}

.contact-form {
  display: grid;
  gap: 1rem;
  margin-top: 1.5rem;
}

.contact-form label {
  display: grid;
  gap: 0.45rem;
  color: var(--text-muted);
  font-size: 0.9rem;
  font-weight: 700;
}

.contact-form input,
.contact-form textarea {
  width: 100%;
  border: 1px solid var(--panel-border);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.72);
  color: var(--text);
  font: inherit;
  padding: 0.9rem 1rem;
  outline: none;
}

:root[data-theme='dark'] .contact-form input,
:root[data-theme='dark'] .contact-form textarea {
  background: rgba(15, 23, 42, 0.5);
}

.contact-form input:focus,
.contact-form textarea:focus {
  border-color: var(--brand-blue);
  box-shadow: 0 0 0 4px rgba(147, 197, 253, 0.18);
}

.contact-form button:disabled {
  cursor: wait;
  opacity: 0.7;
}

.form-status {
  color: #0f766e;
  font-weight: 700;
  line-height: 1.6;
}

.form-status--error {
  color: #b91c1c;
}

.contact-message,
.contact-models {
  padding: 2rem;
}

.contact-models__list {
  margin-top: 1.5rem;
  padding-left: 1.2rem;
  color: var(--text-muted);
  line-height: 1.9;
}

.contact-models__list li + li {
  margin-top: 0.6rem;
}

@media (max-width: 980px) {
  .contact-grid {
    grid-template-columns: 1fr;
  }
}
</style>
