# RFC 0074 - Redact Custom Patterns

- **Status**: Draft
- **Author**: Cursor
- **Date**: 2026-07-03
- **Parent**: RFC 0026 (Redact PDF)

## 1. Objective

Let users define, save, and run custom regex (or keyword list) searches for redaction beyond built-in SSN / credit card / email patterns.

## 2. Problem

RFC 0026 ships three fixed patterns. Enterprises need phone numbers, account IDs, internal tokens, multi-language formats.

## 3. Scope

| Feature | v1 |
|---|---|
| User-entered regex per session | Yes |
| Named preset library (localStorage) | Optional |
| Validate regex before scan (no ReDoS) | Yes |
| ICU / locale-aware phone patterns | Follow-up within this RFC if time |

## 4. UI

- Text field + "Add pattern" in redact tool sidebar
- List active custom patterns with enable/disable
- Merge results into same `RedactRegion[]` pipeline as RFC 0026

## 5. Success criteria

- [ ] Custom regex finds matches on sample PDF
- [ ] Invalid regex shows inline error (no crash)
- [ ] Custom + built-in patterns combinable
- [ ] i18n for custom pattern UI (11 locales)
