<template>
  <section class="section-shell contact-page">
    <div class="contact-grid">
      <div class="panel-dark contact-intro text-left">
        <section-intro
          eyebrow="Contact"
          title="Start with the problem, not the pitch."
          copy="Tell me about the decision you need to make, the challenges your team faces, and the support you are looking for."
        />
        <p class="contact-kicker">
          Available for advisory, interim leadership, and targeted technical
          engagements.
        </p>
      </div>

      <div class="panel contact-panel text-left">
        <h2
          id="book-intro"
          tabindex="-1"
          class="contact-panel__title text-gray-900"
        >
          Request a 1-hour introductory call
        </h2>
        <p class="contact-panel__copy">
          Suggest a time and share a little context. I will reply by email to
          agree a time; submitting this form does not confirm a booking.
        </p>

        <form class="contact-form" @submit.prevent="submitBooking">
          <fieldset :disabled="!ready || bookingStatus === 'sending'">
            <legend class="sr-only">Request an introductory call</legend>
            <label class="honeypot" aria-hidden="true"
              >Website<input
                v-model="bookingForm.website"
                tabindex="-1"
                autocomplete="off"
                name="booking-website"
            /></label>
            <label>
              <span>Name</span>
              <input
                v-model="bookingForm.name"
                type="text"
                name="booking-name"
                autocomplete="name"
                maxlength="120"
                required
              />
            </label>
            <label>
              <span>Your email</span>
              <input
                v-model="bookingForm.email"
                type="email"
                name="booking-email"
                autocomplete="email"
                maxlength="180"
                required
              />
            </label>
            <label>
              <span>Preferred time</span>
              <span id="booking-timezone" class="field-hint"
                >Timezone: {{ timezone }}</span
              >
              <input
                v-model="bookingForm.requestedAt"
                type="datetime-local"
                name="booking-time"
                :min="minimumTime"
                aria-describedby="booking-timezone"
                required
              />
            </label>
            <label>
              <span>Context</span>
              <textarea
                v-model="bookingForm.message"
                name="booking-message"
                rows="4"
                maxlength="1200"
                placeholder="What would be useful to discuss?"
              />
            </label>
            <button
              class="primary-button"
              type="submit"
              :disabled="bookingStatus === 'sending'"
            >
              {{
                bookingStatus === 'sending'
                  ? 'Sending request...'
                  : 'Request an introductory call'
              }}
            </button>
            <p
              role="status"
              aria-live="polite"
              aria-atomic="true"
              :class="[
                'form-status',
                bookingStatus === 'error' ? 'form-status--error' : '',
              ]"
            >
              {{ bookingMessage }}
            </p>
          </fieldset>
        </form>
        <noscript><p>Enable JavaScript to send this form.</p></noscript>
      </div>
    </div>

    <div class="contact-grid contact-grid--lower">
      <div class="panel contact-message text-left">
        <h2 class="contact-panel__title text-gray-900">
          Send a private message
        </h2>
        <p class="contact-panel__copy">
          Share your question and I will reply using the email address you
          provide. Please leave out passwords and confidential client
          information.
        </p>

        <form class="contact-form" @submit.prevent="submitContact">
          <fieldset :disabled="!ready || contactStatus === 'sending'">
            <legend class="sr-only">Send a message</legend>
            <label class="honeypot" aria-hidden="true"
              >Website<input
                v-model="contactForm.website"
                tabindex="-1"
                autocomplete="off"
                name="contact-website"
            /></label>
            <label>
              <span>Name</span>
              <input
                v-model="contactForm.name"
                type="text"
                name="contact-name"
                autocomplete="name"
                maxlength="120"
                required
              />
            </label>
            <label>
              <span>Your email</span>
              <input
                v-model="contactForm.email"
                type="email"
                name="contact-email"
                autocomplete="email"
                maxlength="180"
                required
              />
            </label>
            <label>
              <span>Message</span>
              <textarea
                v-model="contactForm.message"
                name="contact-message"
                rows="5"
                maxlength="3000"
                required
              />
            </label>
            <button
              class="secondary-button"
              type="submit"
              :disabled="contactStatus === 'sending'"
            >
              {{
                contactStatus === 'sending'
                  ? 'Sending message...'
                  : 'Email Mark'
              }}
            </button>
            <p
              role="status"
              aria-live="polite"
              aria-atomic="true"
              :class="[
                'form-status',
                contactStatus === 'error' ? 'form-status--error' : '',
              ]"
            >
              {{ contactMessage }}
            </p>
          </fieldset>
        </form>
        <noscript><p>Enable JavaScript to send this form.</p></noscript>
      </div>

      <div class="panel contact-models text-left">
        <section-intro
          eyebrow="Good Reasons To Reach Out"
          title="Ways we can work together."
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
import { postForm } from '../lib/forms.js';

export default {
  name: 'ContactPage',
  components: { SectionIntro },
  data() {
    return {
      ...contactContent,
      ready: false,
      timezone: 'your local timezone',
      minimumTime: '',
      bookingForm: {
        name: '',
        email: '',
        requestedAt: '',
        message: '',
        website: '',
      },
      contactForm: { name: '', email: '', message: '', website: '' },
      bookingMessage: '',
      bookingStatus: 'idle',
      contactMessage: '',
      contactStatus: 'idle',
      attempts: {},
    };
  },
  mounted() {
    this.ready = true;
    this.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const now = new Date();
    this.minimumTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  },
  methods: {
    submitBooking() {
      const date = new Date(this.bookingForm.requestedAt);
      if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) {
        this.bookingStatus = 'error';
        this.bookingMessage = 'Choose a future date and time.';
        return;
      }
      return this.submitForm('booking', {
        ...this.bookingForm,
        requestedAt: date.toISOString(),
      });
    },
    submitContact() {
      return this.submitForm('contact', { ...this.contactForm });
    },
    async submitForm(kind, form) {
      if (this[`${kind}Status`] === 'sending' || !this.ready) return;
      this[`${kind}Status`] = 'sending';
      this[`${kind}Message`] = '';
      try {
        const fingerprint = JSON.stringify(form);
        if (this.attempts[kind]?.fingerprint !== fingerprint) {
          this.attempts[kind] = {
            fingerprint,
            submissionId: crypto.randomUUID(),
            submittedAt: new Date().toISOString(),
          };
        }
        const { submissionId, submittedAt } = this.attempts[kind];
        await postForm(`/api/${kind}`, { ...form, submissionId, submittedAt });
        this[`${kind}Status`] = 'sent';
        this[`${kind}Message`] =
          kind === 'booking'
            ? 'Request received. I will reply by email to confirm a suitable time.'
            : 'Message received. I will reply using the email address you provided.';
        this[`${kind}Form`].message = '';
        if (kind === 'booking') this.bookingForm.requestedAt = '';
        delete this.attempts[kind];
      } catch (error) {
        this[`${kind}Status`] = 'error';
        this[`${kind}Message`] = error.message;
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

.contact-form fieldset {
  display: grid;
  gap: 1rem;
  min-width: 0;
  padding: 0;
  margin: 0;
  border: 0;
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
  color: var(--status-success);
  font-weight: 700;
  line-height: 1.6;
}

.form-status--error {
  color: var(--status-error);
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
