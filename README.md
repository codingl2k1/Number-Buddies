# Number Buddies · 数字好朋友

A bilingual addition game with local Mandarin and English speech recognition. The game runs in Chrome or Safari on Apple Silicon.

## Run it

[Install uv](https://docs.astral.sh/uv/getting-started/installation/) (on macOS with Homebrew, run `brew install uv`). In this directory, run the following command.

```sh
uv run serve.py
```

Open [Number Buddies](http://127.0.0.1:8000). On the first run, uv sets up Python 3.12 and the pinned speech package. The launcher downloads the 163 MB SenseVoice INT8 archive and verifies its checksum before caching the model in `~/.cache/number-buddies` (or under `$XDG_CACHE_HOME`). Keypad and keyboard play are available while voice loads.

The model download uses the environment's HTTPS proxy when configured. If your proxy listens on port 10807, run the following command before launching.

```sh
export https_proxy="http://127.0.0.1:10807"
```

After Python, the package, and the model are cached, launch with `uv run --offline serve.py`. The game and speech recognizer share the same loopback address. Recordings are processed in memory on the Mac.

## Play

Choose a round length, pace, difficulty, and speech language in Quick Setup. Select **Test Mic** to grant browser microphone permission and try saying a number. During play, tap the microphone or press **Space** while the equation is focused. You can also tap any keypad number or type up to two digits on the equation and press **Enter**. **Esc** opens Pause.

For the live voice check, try every number from 0 to 18 in both languages in Chrome and Safari on the intended Mac. Include the child's speech, short Mandarin numbers such as 一 and 八, quiet answers, silence, and game audio from the speakers. Record exact matches, false accepts, and the median and 95th-percentile delay from speech end to visible feedback before setting recognition targets.
