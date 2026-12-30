# CLAUDE.md

An Android app that shows lyrics with furigana and translation, following Spotify.

## Commands

```bash
git submodule update --init
(cd lyrics-furigana && bun install)
(cd web && bun install && bun test src && bun run build)   # writes web/app.html, which is committed
(cd android && ./gradlew testDebugUnitTest assembleDebug)
```

The furigana and translation code is the desktop extension's, in the `lyrics-furigana` submodule. Change it in that repository, then move the submodule to the new commit.

## Releasing

Work goes to `main`. Users get the `release` branch: the installed app downloads `web/app.html` from it, and a push there that changes `android/` publishes an APK.

```bash
git push origin main:release
```

`release` only moves forward; never commit to it directly.

A page that needs more of the bridge than an installed app offers is ignored by it: keep new bridge methods optional.

## Comments

This repo is public. Comments, commit messages and docs say what the code does and why, never where the idea or implementation came from, and name no other projects used as references. Names that are part of real behaviour are fine.
