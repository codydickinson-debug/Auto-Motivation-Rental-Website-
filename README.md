# Auto-motivation Rentals — Website

Car rental site for Auto-motivation Enterprises. Built in vanilla HTML/CSS/JS with Vercel serverless functions, matching the design language of the Auto Pals USA buying site.

## Local preview (no build step)

1. Open the `public/` folder
2. Double-click `home.html` to view in browser

That's it for the front-end. Forms will log to console in demo mode (no API keys needed).

## Pages

- `home.html` — landing page (hero, fleet preview, why us, CTA)
- `fleet.html` — full fleet grid, click any car to reserve
- `vehicle.html` — vehicle detail + booking widget (?id=...)
- `about.html` — company story
- `contact.html` — contact form

## Backend

- `api/email.js` — SendGrid templates (booking confirmation, contact form, staff notifications)
- `api/booking.js` — creates Google Calendar event for the rental period and sends confirmation

## Deploy to Vercel

```
npm install -g vercel
vercel login
vercel
vercel --prod
```

Then in the Vercel dashboard add these environment variables:

- `SENDGRID_API_KEY`
- `FROM_EMAIL` (verified SendGrid sender)
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REFRESH_TOKEN`
- `GOOGLE_CALENDAR_ID`

(See the buying-site README at `auto-motivation/README.md` for step-by-step instructions on getting Google credentials — same process.)

## Contact

- automotivationent@gmail.com
- +1 954 914 3862
- Pompano Beach, FL
