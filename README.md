# appointment-slots

A free, forkable booking page for anyone who sells their time: clinics, tutors, barbers, consultants.

You send a client your open time slots as **one link** over WhatsApp or email. They pick a slot, enter their name and phone, and send the booking request back to you on WhatsApp or email. No server, no accounts, no cost: it runs on GitHub Pages.

- **Offer links** carry exactly the slots you chose. They expire after the last slot passes, or earlier if you set a time limit (2 hours to 7 days, or custom).
- **Any time, any length.** Working hours can start at any minute (10:10, 11:15) with any slot length (10, 15, 20 minutes), per day. When sending, add extra one-off times or fill a range, e.g. "10:10 to 15:00 every 10 minutes".
- **Mobile first.** Clients and the Provider mostly use phones; every page is designed for a phone screen first.
- **Public page** shows your weekly hours for the next few days, for clients who just visit your site.
- **Request, not auto-booking.** A booking is a request until you reply to confirm it. See [ADR 0001](docs/adr/0001-static-site-request-only-booking.md).
- **Did it send?** After tapping WhatsApp or email, the client sees "Did your message go through?" with *Edit & resend*, *Try the other channel* and *Copy message*. Unsent details are kept in the browser.
- **English and Arabic** (right-to-left) built in. Add a language by copying `src/locales/en.js`.
- Custom **logo, title, tagline, colour and link-preview thumbnail**.

## Quick start

1. Click **Use this template** to copy this repo to your GitHub account.
2. In your copy: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Open your new site. Until it is set up, it shows **Start setup**. Fill in your name, contact, logo (choose an image, no files to upload), colour, hours and time zone, tap **Preview my page** to see it, then save the generated `config.json` into the repo (a button opens it for editing on GitHub). Wait a minute for the site to redeploy. You can return to `/setup.html` any time to change things.

A filled-in example is in [examples/clinic.config.json](examples/clinic.config.json).

Then:

- Bookmark `https://<you>.github.io/<repo>/provider.html`. Untick slots you don't want to offer, choose how long the link stays valid, and tap **WhatsApp**, **Email** or **Share**.
- Put `https://<you>.github.io/<repo>/` on your profile or business card as your public booking page.

The logo you choose on the setup page is resized in your browser and stored inside `config.json`; the build turns it into a real image file for the browser tab icon and the WhatsApp link preview. (If you point `brand.logo` at an SVG file instead, WhatsApp ignores it for previews; use a PNG or JPG.)

## How slots work

`config.json` holds a weekly template (working hours, with a gap between two ranges acting as a break; a range may carry its own slot length, e.g. `["09:10", "13:00", 10]`), the default slot length, days ahead, and minimum notice. All times are in the Provider's time zone. The app does not know which slots are already taken: untick them when you send an Offer, and confirm each request by replying.

## Development

```bash
npm test            # unit tests (Node 20+)
npm run serve       # http://localhost:8000 (ES modules need http, not file://)
npm run build       # copies the site to dist/ and injects link-preview tags
```

No dependencies and no build step are needed to run the site. The code is plain ES modules: `src/slots.js`, `src/offer.js`, `src/links.js` and `src/messages.js` are pure and tested; `app.js`, `provider.js` and `setup.js` are the pages.

## Roadmap

A one-tap "Confirm / Sorry, taken" reply helper for the Provider, an optional shared backend that marks slots as taken, and per-client time zones.

## Limits worth knowing

- Link expiry is checked in the client's browser, so it stops honest clients from using stale links but is not a security boundary.
- The `/provider.html` and `/setup.html` pages have no login. They only build messages and a config file; they cannot change your site.

MIT licence. See [GLOSSARY.md](GLOSSARY.md) for the project's vocabulary.
