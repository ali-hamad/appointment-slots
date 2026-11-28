# User guide: using appointment-slots on GitHub

For the person who runs the page (the Provider, for example a doctor) and whoever helps set it up. No coding is needed. All of it works from a phone or a computer.

Replace `<you>` and `<repo>` below with your GitHub username and repository name. For example `https://ali-hamad.github.io/appointment-slots/`.

## Part 1. One-time setup (about 10 minutes)

### 1. Get your own copy
1. Sign in to GitHub (create a free account if you do not have one).
2. Open the template repository and tap **Use this template → Create a new repository**.
3. Choose a name (for example `clinic-booking`), keep it **Public**, and tap **Create repository**.

### 2. Turn the site on
1. In your new repository, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Open the **Actions** tab. If a banner asks you to enable workflows, tap **I understand my workflows, go ahead and enable them**.
4. A new copy has not been deployed yet, so start it yourself: tap **Deploy to GitHub Pages** in the left list, then **Run workflow → Run workflow**. Wait about a minute and refresh until it shows a green tick. If it shows red, check that Pages is set to **GitHub Actions** (step 2) and tap **Re-run all jobs**.
5. Your site address is `https://<you>.github.io/<repo>/`. Open it. It shows a sample clinic ("Dr. Sample") with a banner saying it is a template; tap **Start setup** to replace the sample data with your own.

### 3. Fill in your details
1. On your site, tap **Start setup** (or open `https://<you>.github.io/<repo>/setup.html`). It asks for the PIN: on a new copy the default PIN is **1234**. The **Start setup** button only appears on a brand-new site; once your details are saved, setup is reached from your provider page.
2. Fill in: your name or clinic name, page title and tagline (each in **English and Arabic**; one language is enough if you use only one), your **WhatsApp number with country code**, email (optional), logo (choose an image from your phone), colour, time zone, and your weekly hours. Slot length can be any number of minutes, and each day can have its own.
3. Tap **Preview my page** to see exactly what clients will see. Fix anything you do not like.
4. Tap **Copy config.json**.

### 4. Save your details to GitHub
1. In your repository, open the file **config.json** and tap the **pencil icon** (Edit this file).
2. Select all the text, delete it, and **paste** what you copied.
3. Tap **Commit changes…**, then **Commit changes** again.
4. Wait about a minute. Open your site address: it now shows your page, with your name and logo.

You are done with setup.

## Part 2. Everyday use

### Send available times to a patient
1. Open `https://<you>.github.io/<repo>/provider.html` and **bookmark it** or add it to your phone's home screen (browser menu → *Add to Home Screen*).
2. The next two times are ticked to start. Tap the times you want to offer (tap again to remove one). **Select all** and **Select none** are there if you need them.
3. Need a time that is not in your usual hours? Open **Add extra times**, pick a day, a start time, and optionally an end time and a length (for example 10:10 to 15:00 every 10 minutes), and tap **Add times**.
4. Choose **Link valid for**: until the last time passes, or a limit such as 24 hours.
5. Optional: type the patient's WhatsApp number or email so the message opens straight to them. Leave it empty to choose the contact inside WhatsApp.
6. Tap **Send via WhatsApp** or **Send via email**. Your app opens with the message ready. Press Send there.
7. Back in the page, tap **Yes, it was sent**. If something went wrong, tap **Edit & resend**, **Try email instead**, or **Copy message**.

The patient sees **only the times you offered**.

### When a patient replies
The patient chooses a time and sends you a WhatsApp or email message with their name, phone and the time they picked. **That is a request, not a confirmed appointment.** Reply to confirm it (or say the time is taken). When you offer times to the next patient, untick the ones you already confirmed.

### Share your booking page
Put `https://<you>.github.io/<repo>/` on your profile or business card. Visitors see a home page with **Ask for an available time**: they enter their name and phone, and send you a WhatsApp or email message asking for times. You then reply by sending them a link from `provider.html`. The home page also has an **I am the provider** button that opens the provider tool. If you would rather let visitors see all your open times, switch on **Also let visitors see all my open times on the home page** in setup (off by default).

## Part 3. Changing your details later
Open your provider page (`provider.html`), tap **Setup**, change what you need, tap **Copy config.json**, then repeat **Part 1, step 4** (edit `config.json` on GitHub and paste). Your changes show after about a minute.

You can also edit `config.json` directly on GitHub if you only need a small change, such as adding days off: `"daysOff": ["2026-12-25"]`.

## Provider PIN
The provider page and the setup page **always ask for a PIN, even the first time**. **The default PIN is 1234** (type 1, 2, 3, 4). Until you change it, the provider page shows a reminder banner. In setup, type a new **PIN of 4 to 8 digits** to replace it. A device stays unlocked for a week. Patients see only the home page and the links you send them; the home page has no Setup button.

The PIN is a simple lock to keep curious visitors out, not strong security: only a scrambled version of it is stored in `config.json`, but someone with technical skill could still get around it. For strong protection, use the Cloudflare admin mode in [deploy.md](deploy.md).

**Forgot your PIN?** Open `config.json` on GitHub (pencil icon), delete the whole `"pin": { ... }` block under `"provider"`, and commit. The pages are then unlocked; open Setup, type a new PIN (or leave it empty to go back to 1234), and save the config again.

## Default working week
A new page starts with **Saturday to Thursday, 9:00 AM to 5:30 PM** in half-hour slots (Friday off). In setup you can untick days, change hours, add a break, or give a day its own slot length (for example 10 or 15 minutes).

## Anonymous usage counts
This app **sends anonymous usage counts by default** to the people who maintain the software, so they can see whether it is being used. It only reports things like "a page was visited", "a link was opened" or "a request was sent", together with your site address. It **never** sends names, phone numbers, notes, your contact details or the times chosen, and it uses no cookies. Clients see a small line at the bottom of the page saying so, and you see the same notice in setup. To switch it off, add `"telemetry": false` at the top level of `config.json` (next to `"provider"`). Details are in [telemetry.md](telemetry.md). Depending on where you work, you may want to mention this in your privacy notice.

## Two languages
Visitors can switch between English and Arabic with the button at the top of the page, and they see your name, title and tagline in the language they chose. The message that opens in WhatsApp or email is written in the language the page is showing. When you send times to a patient from `provider.html`, switch the page to the patient's language first if you want the message in that language.

## Troubleshooting

| Problem | What to do |
|---|---|
| The site shows a "404" page | Wait a minute after the first deploy, and check **Settings → Pages → Source: GitHub Actions**. |
| Still shows "not set up yet" after saving | Make sure `config.json` has your name and a WhatsApp number or email. Wait a minute and refresh. |
| Old information shows | Refresh the page, or open it in a private tab. Changes take about a minute to appear. |
| WhatsApp does not open | Tap **Copy message** and paste it into WhatsApp yourself. Check the number includes the country code. |
| A patient says the link does not work | The link may have expired (see **Link valid for**). Send a new one. |
| The times are wrong by some hours | Set the right **time zone** in setup. |

## Keeping your copy safe
Only you (the repository owner) can change your copy. Other people can suggest changes only through a pull request, which you can ignore or accept. Do not add other people as collaborators unless you want them to be able to change your page.
