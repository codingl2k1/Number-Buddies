# Number Buddies · 数字好朋友

A bilingual addition game with local Mandarin and English speech recognition. The game runs in Chrome or Safari on Apple Silicon.

## Run it

[Install uv](https://docs.astral.sh/uv/getting-started/installation/) (on macOS with Homebrew, run `brew install uv`). In this directory, run the following command.

```sh
uv run serve.py
```

Open [Number Buddies](http://127.0.0.1:8000). On the first run, uv sets up Python 3.12 and the pinned speech package. The launcher downloads the 163 MB SenseVoice INT8 archive and verifies its checksum before caching the model in `~/.cache/number-buddies` (or under `$XDG_CACHE_HOME`). Keypad and keyboard play are available while voice loads.

After Python, the package, and the model are cached, launch with `uv run --offline serve.py`. The game and speech recognizer share the same loopback address. Recordings are processed in memory on the Mac.

## Play

Choose a round length, pace, difficulty, and scene in Quick Setup. You can also switch scenes from Pause during a round. The language setting applies to both the interface and speech recognition. In Mandarin mode, voice answers must be recognized as Chinese number words. Select **Test Mic** to grant browser microphone permission and try saying a number. During play, tap the microphone or press **Space** while the equation is focused. You can also tap any keypad number or type up to two digits on the equation and press **Enter**. **Esc** opens Pause.

Title music starts as soon as the browser allows it. Select **Play music** on the title screen or interact with the page to start it if autoplay is blocked. The volume slider controls all background music, and the round summary plays a quiet loop after the finale chime. Edit the loops in [music.js](resources/audio/music.js) and the sound effects in [effects.js](resources/audio/effects.js).

Turn on **Hands-free voice play** in Setup and allow microphone access when the round starts. Wait for **Listening** and say the answer. The next question opens and listens automatically after correct-answer feedback. Say **“Pause”**, **“Resume”**, or **“Finish round”** in English mode, or **“暂停”**, **“继续”**, or **“结束本轮”** in Mandarin mode. When **Show Me** is available, say **“Show answer”** or **“看答案”**. A spoken pause listens for a spoken resume. The microphone button turns hands-free listening off or back on for the round.

For the live voice check, try every number from 0 to 18 in both languages in Chrome and Safari on the intended Mac. Include the child's speech, short Mandarin numbers such as 一 and 八, quiet answers, silence, and game audio from the speakers. Record exact matches, false accepts, and the median and 95th-percentile delay from speech end to visible feedback before setting recognition targets.

## Change the artwork

- Edit the entries for digits 0 through 9 in [numbers.js](resources/numbers.js) to replace a Buddy's shape, colours, face placement, or accessories. The title, equation, and counting blocks all use these same resources.
- To add a scene, copy [Sunny Meadow](resources/scenes/sunny-meadow.js) or [Moonlight Lagoon](resources/scenes/moonlight-lagoon.js). Give the copy a unique ID and names in both languages, then add it to the list in [the scene registry](resources/scenes/index.js).
- Use the `scene-backdrop` and `scene-foreground` classes to place SVG art in the sky or along the bottom of the screen. Each scene supplies its own sky colours, listening glow, and animations.
