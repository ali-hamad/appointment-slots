# Deploying appointment-slots

Pick one. All three use the same files.

| | Setup | Edit settings in the web page | Booked times hidden automatically |
|---|---|---|---|
| **A. GitHub Pages** | Free, about 5 minutes | No (save `config.json` to the repo) | No (untick when sending) |
| **B. Cloudflare Pages + admin mode** | Free, about 15 minutes | **Yes** | **Yes** |
| **C. Any static host** (Netlify Drop, etc.) | Free, drag and drop | No | No |

## A. GitHub Pages (simplest)

1. Click **Use this template** on the repository to copy it to your account.
2. In your copy: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Open `https://<you>.github.io/<repo>/`, tap **Start setup**, fill in the form, and save the generated `config.json` into the repo.

## B. Cloudflare Pages with admin mode

Do this once; afterwards the Provider never needs GitHub or code.

1. Copy the repo to your GitHub account (**Use this template**).
2. In the Cloudflare dashboard: **Workers & Pages → Create → Pages → Connect to Git**, and pick the repo.
   - Build command: `node scripts/build.mjs`
   - Build output directory: `dist`
3. Create the storage: **Storage & Databases → KV → Create a namespace** (any name).
4. In your Pages project: **Settings → Bindings → Add → KV namespace**. Variable name **`SLOTS_KV`**, choose the namespace you created.
5. **Settings → Variables and Secrets → Add** a secret named **`ADMIN_PASSWORD`** with the password the Provider will use.
6. Redeploy (**Deployments → Retry**, or push any commit).
7. Open `https://<project>.pages.dev/setup.html`, fill in the form, and tap **Save to my site**. It asks for the admin password once and remembers it on that device.

Then, on `/provider.html`, **Mark booked times** lets the Provider tap times that are taken. They disappear from every Offer link and from the optional open-times list on the home page.

Notes:
- The dashboard labels can change; the names that matter are `SLOTS_KV` and `ADMIN_PASSWORD`.
- Only the admin routes need the password. The saved config and the list of booked times are public (they are shown on the page anyway). No client names or phone numbers are ever stored; they only travel inside the WhatsApp or email message.
- To limit password guessing further, add a Cloudflare rate-limiting rule for `/api/login`, `/api/config` and `/api/booked`.
- Try it locally without Cloudflare: `ADMIN_PASSWORD=test npm run dev`, then open http://localhost:8001/setup.html.

## C. Any static host

```bash
npm run build      # creates dist/
```

Upload the `dist/` folder to Netlify Drop, Cloudflare Pages direct upload, or any static host. You get the same static behaviour as option A.

## Config reference: names in two languages

`provider.name`, `brand.title`, `brand.tagline` and `brand.description` can each be plain text or one text per language:

```json
"provider": { "name": { "en": "Dr. Layla", "ar": "د. ليلى" } },
"brand": { "title": { "en": "Layla Dental Clinic", "ar": "عيادة ليلى للأسنان" } }
```

A visitor sees their own language, or the other one if theirs is missing. Link previews (WhatsApp) cannot know the viewer's language, so they show every language in the title, default language first.

## About the Provider PIN

On static hosting (options A and C) the PIN is checked in the browser, so it only keeps casual visitors out of the provider page and setup. Only a salted hash is stored, never the PIN itself, but a determined person can still bypass it. The Cloudflare admin mode (option B) protects saving settings and marking booked times with a real server-side password (`ADMIN_PASSWORD`).

## Usage statistics

Optional and off by default. With a GoatCounter site code in `config.json` (`"analytics": { "goatcounter": "your-code" }`, or set it in Setup), the pages load GoatCounter's script and count page views on the client pages plus these events: `offer-opened`, `offer-expired`, `offer-invalid`, `ask-whatsapp`, `ask-email`, `ask-confirmed`, `booking-whatsapp`, `booking-email`, `booking-confirmed`, `offer-sent-whatsapp`, `offer-sent-email`. Only event names are sent, never personal data or chosen times. Previews and `localhost` are never counted.
