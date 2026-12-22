# Fastest Phone Normalizer

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/zichen1003/fastest-phone-normalizer/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/zichen1003/fastest-phone-normalizer/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)

Repository: [zichen1003/fastest-phone-normalizer](https://github.com/zichen1003/fastest-phone-normalizer)

Normalizes messy international phone numbers to E.164 (or `INVALID`),
one answer per input line, following the competition's seven-step rule
and its table of 46 calling codes.

## Approach

- `main.ts` is a one-line import of `main.mjs`, so Node's type-stripping
  cost stays minimal.
- One pass over the input bytes: digits are collected into a small
  preallocated array, noise characters are skipped, extensions
  (`x`, `ext`, `ext.`, `extension`, `#`, any letter case) are validated
  and dropped, and anything else invalidates the line.
- Calling-code lookup uses precomputed packed tables (allowed national
  lengths as a bit mask, trunk-0 flag, Italy's keep-the-0 flag) indexed
  directly by the two- or three-digit code — no regex, no per-line
  string allocation.
- Answers are written straight into a preallocated output buffer and
  flushed with a single synchronous write. The whole run is one
  function, so the hot variables are locals rather than module scope.

The program reads the only file in `$MAKEFUN_INPUT_DIR` (fallback
`/input`) and writes the matching `.out` file to `$MAKEFUN_OUTPUT_DIR`
(fallback `/output`).

## License

MIT
