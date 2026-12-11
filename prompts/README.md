# AI Session History

This folder holds the complete AI session history behind this submission, exported
directly from OpenCode's local session store. Nothing was summarised, reordered or
removed; only credentials were redacted (see below).

## Session

| | |
| --- | --- |
| Tool | OpenCode |
| Model | SubQ Savant 1.4 (`opencode`) |
| Session ID | `ses_d9b460097ffen0DReYE5bBfmRe` |
| Date | 11 December 2026 |
| Project | Event Ticket Booking System — Incubyte Software Craftsperson Apprenticeship |

## Files

| File | Format | Records | Contents |
| --- | --- | --- | --- |
| `opencode-session-01-messages.jsonl` | JSONL | 124 | One record per message (user, assistant, synthetic, idle, model-switched) |
| `opencode-session-01-parts.jsonl` | JSONL | 309 | One record per message part: `text`, `reasoning`, `tool` calls and their results |
| `manifest.json` | JSON | — | Machine-readable metadata for this export |

## Format

Each line is a JSON object exactly as stored in OpenCode's SQLite tables
`session_message` and `session_part`:

- **Messages** carry `id`, `session_id`, `type`, `seq`, `time_created`, `time_updated`
  and `data` (a nested JSON string).
- **Parts** carry `message_id`, `session_id`, `ordinal`, `type`, `call_id`, timestamps
  and `data`. Join them to messages by `message_id` and read them in `ordinal` order.

To browse just the message types:

```powershell
Get-Content prompts/opencode-session-01-messages.jsonl |
  ForEach-Object { ($_ | ConvertFrom-Json).type }
```

## Redactions

As permitted by the assessment instructions, credentials are replaced with `[REDACTED]`:
the MongoDB connection password, the JWT signing secret and the seeded admin password.
No other content was altered.
