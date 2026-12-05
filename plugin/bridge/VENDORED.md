# Vendored: hermes-room bridge

Source: `kvnloo/hermes-meetings`, PR #15, branch `room/l3-bridge`, directory `room/bridge/`,
commit `b0cb26f5feaad4dc0790b967b107fa8f2414f149` (`b0cb26f`), plus `room/CONTRACT-QUESTIONS-L3.md`
from the same commit.

The first commit that adds this directory is a byte-for-byte copy (no `__pycache__`). Every later
change is a separate commit on `canvas/plugin`; `git log -- plugin/bridge` lists them.

## Licence

In hermes-meetings this code is GPL-3.0-only. It moved here under MIT, Ripple's licence, the same
way lane R1 moved `canvas/`, `sync/` and `turn-worker/` (ripple commit `6522c69`): the moved code
is the owner's own. If that reading is wrong, see `docs/QUESTIONS-R2.md` Q1.
