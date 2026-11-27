# Static site with request-only booking (no backend)

The app is a static site deployed to GitHub Pages. It sends nothing itself: a Booking Request is a prefilled WhatsApp (`wa.me`) or email (`mailto:`) message that the Client sends from their own device, and the Provider confirms by replying. We chose this over a hosted backend or the WhatsApp Business API so anyone can fork and deploy it for free with no accounts, servers or secrets.

## Consequences

- The app cannot know whether a message was actually sent or whether a Slot was already taken. The Client flow therefore keeps a draft, asks "did it send?", and offers edit, resend, copy and switch-channel. The Provider confirms by hand and unticks taken Slots when sending an Offer.
- An optional shared backend (e.g. Supabase) could be added later to mark Slots taken, without changing the Booking Request flow.
