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
- Run `pnpm typecheck`, `pnpm test` and `pnpm build`; CI runs all three against a fresh database.
- Add or update tests for the behavior you change (see **Tests** below).
- Schema changes go in a new numbered file under `db/migrations/`. Never edit a migration that has already been released.
- Data access stays in `lib/*` modules with parameterized SQL, and every API route checks workspace access through `lib/access.ts` / `lib/permissions.ts`.
- Use clear commit messages in the existing style (`feat: …`, `fix: …`, `docs: …`).

## Tests

Tests use [Vitest](https://vitest.dev/) and live in `tests/`:

- `tests/unit/`: fast tests for code that does not touch the database. Run with `pnpm test:unit`.
- `tests/integration/`: calls the real API route handlers as different users against PostgreSQL, to check who can see and change what. Run with `pnpm test:integration`.

Integration tests need the local database from `docker compose up -d`. They create, wipe and migrate a separate `hub_test` database on every run, so your development data is never touched. Point them elsewhere with `TEST_DATABASE_URL`; the database name must end in `_test`.

Any new API route that reads or changes workspace data should get an access-control test in `tests/integration/access-control.test.ts`.

## Reporting bugs and requesting features

Open a GitHub issue with steps to reproduce, what you expected, and what happened. For security problems, follow [SECURITY.md](SECURITY.md) instead.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
