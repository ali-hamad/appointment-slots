# Optional Cloudflare "admin mode" alongside the static default

Static GitHub Pages stays the default (ADR 0001), but the repo also contains a Cloudflare Pages Function (`functions/api`) with a KV store and one admin password. When it is deployed, the setup page can save the config in the browser and the Provider can mark Slots as booked so they disappear from every link. The client code detects the backend at runtime (`GET api/config`), so the same files run on both hosts and nothing breaks when there is no backend.

We chose Cloudflare over Supabase or Firebase because it needs no separate database account or API keys in the client, and the free tier covers a clinic. The cost is a more involved one-time setup (a KV namespace, a binding, a password), and the password protects the admin routes only: the config and the list of booked times are public by design, and no client personal data is ever stored.
