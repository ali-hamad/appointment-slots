# Contributing

Thanks for helping. Only the repository owner can push to this repository. Everyone else contributes through a pull request:

1. Fork the repository.
2. Create a branch in your fork and make your change.
3. Run `npm test` (Node 20 or newer). Add a test when you change slot, link or message logic.
4. Open a pull request against `main` and describe what changed and why.

The owner reviews every pull request. The **Test** check must pass before it can be merged.

Please keep it simple: no runtime dependencies and no build step for the site itself, and keep every screen usable on a phone.

If you copied this repository as a template for your own page, none of this applies to your copy.

## How the repository is protected

- Only the owner has write access. There are no other collaborators.
- `main` requires a pull request and one approval, and the **Test** check must pass. The owner can still push directly. Force-pushes and deleting `main` are blocked.
- Workflows from first-time or outside contributors do not run until the owner approves them, and workflows get read-only access by default.
