# Static site with no backend; bookings are requests, not confirmed bookings

The app is a static site deployed on GitHub Pages. It sends nothing itself: the Client's WhatsApp or email opens with a prefilled Booking Request and the Client presses Send, and the Provider replies with a Confirmation. We chose this over a shared backend (Supabase, Firebase) or the WhatsApp Business API so that anyone can fork and deploy it for free in minutes, with no server, accounts or secrets.

## Consequences

- The app cannot know whether a Slot is already taken. Two Clients can request the same Slot, and the Provider resolves it by hand.
- The Provider unticks taken Slots when composing each Offer. The Public Page states that availability is confirmed by message.
- An optional backend that marks Slots as taken can be added later without changing the Offer or Booking Request flow.
