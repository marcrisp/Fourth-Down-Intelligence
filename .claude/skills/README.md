# Agent skills for this repository

Project-scoped skills that Claude Code loads automatically when working in this
repository. They belong to this repository only; nothing here is installed
into a personal skills directory or shared with other repositories.

| Skill | Purpose | Source |
|---|---|---|
| [`code-review-skill`](code-review-skill/SKILL.md) | Structured PR and code review: review phases, severity labels (blocking / important / nit), and per-language and cross-cutting guides (TypeScript, React, CSS, security, performance, SQL injection, XSS, N+1 queries) | Third party, vendored (see below) |

## Vendored: `code-review-skill`

- **Upstream:** https://github.com/awesome-skills/code-review-skill
- **Commit:** `4850184dfd7765ea7b3c5c4e9b6cf8e0815ee7cb`
- **License:** MIT, kept in [`code-review-skill/LICENSE`](code-review-skill/LICENSE)
- **Copied:** `SKILL.md`, `LICENSE`, `assets/`, `reference/`, `scripts/pr-analyzer.py`. Unchanged from upstream.
- **Left out:** the upstream README, website (`index*.html`), `CONTRIBUTING.md`, `.hive/` and the analyzer's test file. None are used by the skill.
- **Checked before adding:** the analyzer script uses only the Python standard library, reads a diff from stdin or a file, and makes no network calls. The guides were scanned for embedded instructions aimed at the agent; none found. Some guide text is in Chinese, as upstream.
- **Note:** the skill's frontmatter allows `WebFetch`. Reviews of this repository's PRs should not need it.

To update, copy the same files from a newer upstream commit and update the commit hash above.

Usage in this repository: `git diff main...HEAD | python3 .claude/skills/code-review-skill/scripts/pr-analyzer.py` gives a size and risk triage. The relevant guides here are `typescript.md`, `react.md`, `css-less-sass.md`, `security-review-guide.md`, `performance-review-guide.md` and `cross-cutting/`.
