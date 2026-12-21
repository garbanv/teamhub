# Contributing to TeamHub

Thanks for your interest in improving TeamHub. This guide covers how to get a local copy running and what a good pull request looks like.

## Getting set up

1. Install Node.js (see `.nvmrc`) and enable pnpm with `corepack enable`.
2. Start PostgreSQL: `docker compose up -d` (listens on port 5434).
3. Copy the environment template: `cp .env.example .env.local`, then set `BETTER_AUTH_SECRET` (`openssl rand -base64 32`).
4. Install and prepare the database:

   ```bash
   pnpm install
   pnpm db:migrate
   pnpm db:seed
   ```

5. Run `pnpm dev` and open http://localhost:3000. The seeded demo accounts are listed in the README.

## Before opening a pull request

- Open an issue first for larger changes, so the approach can be agreed before you invest time.
- Keep pull requests focused on one change.
- Run `pnpm typecheck` and `pnpm build`; CI runs both against a fresh database.
- Schema changes go in a new numbered file under `db/migrations/`. Never edit a migration that has already been released.
- Data access stays in `lib/*` modules with parameterized SQL, and every API route checks workspace access through `lib/access.ts` / `lib/permissions.ts`.
- Use clear commit messages in the existing style (`feat: …`, `fix: …`, `docs: …`).

## Reporting bugs and requesting features

Open a GitHub issue with steps to reproduce, what you expected, and what happened. For security problems, follow [SECURITY.md](SECURITY.md) instead.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
