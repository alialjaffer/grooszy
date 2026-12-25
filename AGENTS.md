# grooszy

Private, self-hosted analysis of Saudi bank statements. Imports Alinma XLSX and
Al Rajhi PDF exports, refuses any statement that does not reconcile against its
own header, blocks duplicate imports, and explains spending in plain language.

Go for parsing, storage, and suggestions. Next.js for the interface.
PostgreSQL for storage.

## Privacy

- Real statements live in `statements/`, which is ignored. Never add it.
- Every example in `docs/` is synthetic. Keep it that way.
- Never print an account number, IBAN, or balance into a tracked file.

## Style

Follow `~/agents/CLAUDE.md`: no em-dashes, no co-author lines, no comments that
restate the code, one-line commit messages.

## Design

The app palette is `web/design/tokens.json`. Every colour in a component comes
from a semantic token. `web/design/theme.css` is generated from the tokens and
is never edited by hand. The design kit that generates and checks it is not
vendored, so run those checks locally before changing a colour.

## Parsers

One Go package per bank. The CLI parses a local export and reports
reconciliation:

```
go run ./cmd/statement statements/<file>.xlsx
go run ./cmd/statement "statements/<file>.pdf" --json=out.json
```

Exit code 0 means the statement reconciled. Exit code 1 means reject the import.
Exit code 2 means the file could not be read or parsed.

## API

`cmd/api` serves the owner-only import API. It needs PostgreSQL and a Keycloak
issuer; `docs/API.md` lists the environment and endpoints.

```
docker run -d --name expense-db -e POSTGRES_PASSWORD=test -e POSTGRES_DB=test -p 5432:5432 postgres:17
export DATABASE_URL='postgres://postgres:test@localhost:5432/test?sslmode=disable'
bash scripts/check-migrations.sh
DATABASE_URL="$DATABASE_URL" go test -race ./...
```

Database tests build and drop their own schema. Without `DATABASE_URL` they skip.

## Rules for every agent

- Write no em-dashes in code, comments, or docs.
- Commit with explicit paths. Never commit `deploy/`, `test-results/`, or a local `.claude/` checkout.
- Style with plain CSS on the design tokens and `@headlessui/react`. Add no UI library.
- Report only results you saw. If you could not run a check, say so.

## Before committing

Enable the hooks once per clone:

```
git config core.hooksPath scripts/hooks
```

- `commit-msg` runs `scripts/check-commit-message.sh`. It refuses a message with more than one line, more than two sentences, a Co-Authored-By line, tool attribution, or an em-dash.
- `pre-commit` refuses statement data, a real Saudi IBAN, or a staged file under `statements/`.

The pre-commit check reads the statements in `statements/` for the owner name, account number, IBAN, and reference numbers. A synthetic IBAN in a test must pass `is_dummy` in `scripts/check-leaks.py`. The script stores no IBAN value and never prints one it matched.
