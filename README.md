# mark-ryan-io

Personal website for Mark Ryan, focused on senior software engineering and cybersecurity advisory.

## Development

```shell
npm install
npm run dev
```

## Production Build

```shell
npm run build
npm run serve
```

## Contact Forms

The contact and booking forms send through Vercel serverless functions. Configure these environment variables in Vercel:

```shell
RESEND_API_KEY=
CONTACT_TO_EMAIL=
CONTACT_FROM_EMAIL=Mark Ryan Website <onboarding@resend.dev>
```

`CONTACT_TO_EMAIL` is never exposed in the frontend. Booking requests include a one-hour `.ics` calendar attachment.

## Linting

```shell
npm run lint
```
