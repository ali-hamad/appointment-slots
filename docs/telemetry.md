# Anonymous usage counts (telemetry)

This explains what the app reports, why, and how the project maintainer reads it. It is for the **maintainer**, not for Providers: Providers get no statistics screen.

## Why
The project is a free template that people copy. GitHub counts forks, but not sites made with **Use this template**, and nothing tells the maintainer whether any of them are really used. These counts answer three questions:

1. How many sites exist, and how many are set up?
2. For each site, how often does the Provider use the app?
3. For each site, how many anonymous visitors open its links?

## What is sent
Only an **event name** and a **site id**, through [GoatCounter](https://www.goatcounter.com) (no cookies). The site id is the address of the site, for example `alice.github.io~clinic` (a GitHub Pages site) or `book.example.com`.

| Event | When |
|---|---|
| `visit` | a client page is loaded |
| `offer-opened` / `offer-expired` / `offer-invalid` | a client opens an offer link (valid, expired, or damaged) |
| `ask-whatsapp`, `ask-email`, `ask-confirmed` | a client asks for times: send tapped, "Yes, it was sent" tapped |
| `booking-whatsapp`, `booking-email`, `booking-confirmed` | a client sends a booking request: send tapped, "Yes, it was sent" tapped |
| `provider-opened` | the Provider unlocks the provider page |
| `offer-sent-whatsapp`, `offer-sent-email` | the Provider taps Send on an offer |
| `setup-started`, `setup-opened` | the setup page is opened (first time, or later) |

## What is never sent
Names, phone numbers, email addresses, notes, the times a client chose, the Provider's contact details, the PIN, or anything typed into a form. "Confirmed" only means the client tapped "Yes, it was sent": the app cannot see inside WhatsApp or email.

Clients are counted as **anonymous visitors**, not as people. GoatCounter groups visits with a hash that changes daily, so the same person on different days looks like different visitors, and nobody can be identified or contacted from the counts. That is deliberate: a booking page for a clinic should not track named patients.

## Disclosure and opting out
- Clients see a short line at the bottom of the page, and the setup page shows a notice, whenever counting is active.
- Any site can switch it off with `"telemetry": false` at the top level of its `config.json`.
- It never runs on `localhost`, or while previewing in setup.
- Anyone who copies the code can also remove it. Depending on where a Provider works, they may want to mention it in their privacy notice.

## Turning it on (maintainer)
It is **off** until a GoatCounter site code is set, so nothing is reported by default.

1. Create a free account at goatcounter.com and a site; note its code (the part before `.goatcounter.com`).
2. Put that code in `TELEMETRY_SITE` in `src/telemetry.js` and deploy. Sites that copy the repo after this will report to your site unless they opt out.
3. Create an API token in GoatCounter (**Settings → API**) with permission to read statistics.

## Reading the numbers
```bash
GOATCOUNTER_SITE=<your-code> GOATCOUNTER_TOKEN=<token> node scripts/adoption-report.mjs --days 30
```

It prints GitHub's fork count and how many forks have Pages on, how many sites actually report usage (this includes template copies), and one row per site: visitors, links opened, requests confirmed, provider sessions and offers sent. Add `--json` for machine-readable output. In GoatCounter itself, the same data appears as paths like `p/<site-id>/offer-opened`.

Notes on the numbers:
- Counts are GoatCounter's own visitor-based counts, so they are approximate and not comparable to raw page loads.
- A site that never opens a page after the telemetry code was added will not appear.
- A copy made before telemetry was turned on never reports unless its owner pulls the update: template copies are independent of this repo.
