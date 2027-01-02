# Number Buddies · 数字好朋友

Number Buddies is a bilingual addition and subtraction game for kids. Practice arithmetic in English or Mandarin Chinese by saying each answer aloud or typing it. Play in Chrome or Safari on an Apple Silicon Mac.

数字好朋友是一款中英双语儿童加减法游戏。孩子可以用普通话或英语说出答案，也可以用键盘作答。游戏可在搭载 Apple 芯片的 Mac 上通过 Chrome 或 Safari 运行。

[Run locally](#run-it) · [How to play](#play) · [Screenshots](#screenshots)

- Choose addition, subtraction, or mixed practice and adjust the difficulty. Animated counting blocks help children work through a question.
- Hear questions read aloud and answer hands-free. Speech recognition and text-to-speech run locally with sherpa-onnx and work offline after setup and model downloads.
- Earn stars for correct answers and collect stickers in the Sticker Album.

## Screenshots

[Browse the 3:4 portrait screenshots](docs/screenshots/portrait).

### Main page

| English | Mandarin | Christmas Village | Quanzhou |
| :---: | :---: | :---: | :---: |
| ![Number Buddies title screen with the player card and language switch in English](docs/screenshots/title-en.png) | ![Number Buddies title screen with the player card and language switch in Mandarin](docs/screenshots/title-zh.png) | ![Christmas Village title screen with festive Number Buddies, Santa's sleigh, and the player card](docs/screenshots/title-christmas.png) | ![Quanzhou title screen with Quanzhou-themed Number Buddies, West Street landmarks, and the player card](docs/screenshots/title-quanzhou.png) |

Portrait — [Christmas Village](docs/screenshots/portrait/title-christmas.png) · [Quanzhou](docs/screenshots/portrait/title-quanzhou.png)

### Scenes

Choose a scene in Settings or switch scenes from Pause. The screenshots show hands-free voice play waiting for a spoken answer to the same equation.

| Sunny Meadow | Moonlight Lagoon | Christmas Village | Quanzhou |
| :---: | :---: | :---: | :---: |
| ![Sunny Meadow scene during a question](docs/screenshots/scene-sunny-meadow.png) | ![Moonlight Lagoon scene during the same question](docs/screenshots/scene-moonlight-lagoon.png) | ![Christmas Village scene with falling snow and Santa's sleigh during the same question](docs/screenshots/scene-christmas-village.png) | ![Quanzhou scene with West Street landmarks and Quanzhou-themed Number Buddies during the same question](docs/screenshots/scene-quanzhou.png) |

Portrait — [Christmas Village](docs/screenshots/portrait/scene-christmas-village.png) · [Quanzhou](docs/screenshots/portrait/scene-quanzhou.png)

### Correct answer and wrong answer

A correct answer brings confetti and sends stars to the jar. A wrong answer brings out counting blocks under each number and another try.

| Correct answer | Wrong answer |
| :---: | :---: |
| ![Confetti and flying stars after a correct answer](docs/screenshots/answer-correct.png) | ![Counting blocks after a wrong answer](docs/screenshots/answer-wrong.png) |

### Round summary

The Adventure Complete summary shows how many equations you solved or revealed, the stars you earned, your best streak, and any Quick Voice Bonuses or new stickers.

![Adventure Complete summary with five equations solved, one answer revealed, and two new stickers](docs/screenshots/round-summary.png)

### Sticker Album

Open the Sticker Book from the title screen or the game’s top bar. Tap a glowing silhouette to place an earned sticker, or tap a locked silhouette to see how to earn it.

**Quanzhou Album.** Progress adds up across rounds in both Mandarin and English. Each sticker unlocks as soon as you meet its goal, and one answer can unlock several stickers. Qingjing Mosque counts both quick voice bonuses, and Laojun Rock Statue counts the faster lightning bonus. Four-Fruit Soup and Quanzhou Marionette start counting their own goals once you earn the two stickers listed on their cards.

![Sticker Album with the Dreamy Sky and Sweet Tales pages open, showing placed stickers, locked silhouettes, and Sleepy Moon ready to stick](docs/screenshots/sticker-album.png)

Play in English during December to earn stickers in the Christmas Limited album.

![Christmas Limited Sticker Album with Christmas Eve Magic and Winter Gift Box pages open, eight placed stickers, and Marshmallow Cocoa ready to stick](docs/screenshots/sticker-album-christmas.png)

Portrait pages — [Christmas Eve Magic](docs/screenshots/portrait/sticker-album-christmas-eve-magic.png) · [Winter Gift Box](docs/screenshots/portrait/sticker-album-winter-gift-box.png)

## Run it

[Install uv](https://docs.astral.sh/uv/getting-started/installation/) (on macOS with Homebrew, run `brew install uv`). In this directory, run the following command.

```sh
uv run serve.py
```

Open [Number Buddies](http://127.0.0.1:8000). On the first run, uv sets up Python 3.12 and the pinned dependencies. The launcher downloads and loads the selected language's streaming Zipformer model in the background: Mandarin uses a 133 MB INT8 streaming Zipformer archive, and English uses a 57 MB streaming Kroko Zipformer archive. When **Voice broadcast mode** is enabled, it also downloads the selected language's neural TTS model: Mandarin uses the 133 MB Matcha Mandarin model (`matcha-icefall-zh-en` + `vocos-16khz-univ.onnx`), and English uses the 350 MB Kokoro v1.0 model (`kokoro-multi-lang-v1_0`). Downloads respect `https_proxy`, and the launcher verifies each archive before caching the model in `~/.cache/number-buddies` (or under `$XDG_CACHE_HOME`). Keyboard play is available while voice loads.

After Python, the package, and the models are cached, launch with `uv run --offline serve.py`. The game and speech recognizer share the same loopback address. Recordings are processed in memory on the Mac.

To listen on another address or port, add `--host` or `--port`, as in `uv run serve.py --host 0.0.0.0 --port 8080`. The launcher prints the address it listens on. With `--host 0.0.0.0`, other devices on the network can open the game at this computer's network address, such as `http://192.168.1.5:8080`, and send speech to the recognizer, so share it only on a network you trust. Browsers allow the microphone only on secure pages, which over plain HTTP means loopback addresses such as `127.0.0.1` and `localhost`. Voice play therefore needs a browser on this computer, and other devices play with the keyboard.

## Play

Select the player card on the title screen to switch players, add a player, or choose an animal avatar. You can have up to four players, including Default Player.

Use **Edit player** to rename Default Player. The new name appears with the same stars, stickers, and practice history.

To remove a named profile, choose **Edit player → Delete player** and confirm. This frees the slot and removes that player's local progress and settings. Default Player is always available.

Choose **English** or **中文** above Play to set the selected player's interface and speech recognition language. In Mandarin mode, voice answers must be recognized as Chinese number words.

Open **Settings → Round** to choose a round length, pace, operation, difficulty, or scene. You can also switch scenes from Pause during a round. Select **Test Mic** under **Audio & Voice** to grant browser microphone permission and try saying a number.

**Hands-free voice play** is on by default. Allow microphone access when the round starts. Read the equation on screen, wait for **Listening**, then say one number. With sound effects enabled, a short chime cues each turn. The microphone keeps listening while the game checks your answer, so you can pause briefly and try again on the same equation. A correct answer advances the round automatically. A wrong answer brings up counting blocks and another try. Unclear speech leaves the score alone.

The browser streams short PCM packets over WebSocket directly to the local streaming Zipformer recognizer as soon as you start speaking, and validates the final result after a short pause.

While a round is on screen, the game keeps the screen on, because voice play can go the whole round without a tap. Like the microphone, this works only on a secure page.

Voice settings are saved for the selected player.

| What you want | English | Mandarin |
| --- | --- | --- |
| Replay the equation animation | Repeat | 再看一遍 |
| Get a counting hint and keep first-try credit | Give me a hint | 提示 |
| Reveal the answer and move on | Show answer | 看答案 |
| Take a break | Pause | 暂停 |
| Continue from a spoken pause | Resume | 继续 |
| Open the round summary | Finish round | 结束本轮 |

**Voice broadcast mode** is also on by default and can be toggled in Settings, Pause, or the top bar during play. When enabled, the game reads each new question aloud in Mandarin (Matcha Mandarin at a gentle pace for young learners) or in American English (Kokoro `af_heart` at a slower pace for young learners). Background music and hands-free listening stay active so the child can answer while the question is read. Select **Preview Voice** in Settings to test it, tap the broadcast button next to the mic to hear a question again, or say **Repeat** / **再说一遍**.

**Quick Answer Bonus** rewards fast first-try spoken answers when ASR is active—with no stressful pre-answer timer bar on screen (keyboard answers earn standard stars). Answering right away triggers a golden **YEAH! / 闪电秒答 (`+2` bonus stars, `4` total)** stamp with a golden flash, starburst rays, and electric sparkle fanfare; answering quickly triggers a **SUPER! / 超快 (`+1` bonus star, `3` total)** stamp with a sparkle chime and extra bonus star. When Voice Broadcast is on, the bonus window begins after the prompt finishes—and answering early during the prompt earns an instant golden bonus.

Turn off **Hands-free voice play** in Settings or Pause to record manually. In manual mode, tap the microphone or press **Space** while the equation is focused. You can type up to two digits on the equation and press **Enter** or select the check mark beside the answer in either mode. **Esc** opens Pause.

Title music starts as soon as the browser allows it. Use the music button under **Audio & Voice** in Settings or interact with the page to start it if autoplay is blocked. The music slider controls all background music, and the round summary plays a quiet loop after the finale chime. Edit the loops in [music.js](resources/audio/music.js) and the sound effects in [effects.js](resources/audio/effects.js).

For the live voice check, try every number from 0 to 18 in both languages in Chrome and Safari on the intended Mac. Include the child's speech, short Mandarin numbers such as 一 and 八, quiet answers, silence, and game audio from the speakers. Record exact matches, false accepts, and the median and 95th-percentile delay from speech end to visible feedback before setting recognition targets.

## Change the artwork

- Edit the entries for digits 0 through 9 in [numbers.js](resources/numbers.js) to replace a Buddy's shape, colours, face placement, or accessories. The title, equation, and counting blocks all use these same resources.
- To add a scene, copy [Sunny Meadow](resources/scenes/sunny-meadow.js) or [Moonlight Lagoon](resources/scenes/moonlight-lagoon.js) and its corresponding artwork folder. Give the copy a unique ID and names in both languages, then add it to the list in [the scene registry](resources/scenes/index.js).
- Set `preview` to the scene's landscape SVG to reuse the artwork in Settings. For layered scenes, put the sky and ground artwork in `scene-backdrop` and `scene-foreground` SVG elements and load them with `layeredArtwork`. Each scene supplies its own sky colours, listening glow, and animations.
- The browser tab icon is [favicon.svg](resources/favicon.svg), which shows Buddy 3 on a green badge. Safari cannot display an SVG tab icon, so after changing it, regenerate [the PNG fallback](resources/favicon-32x32.png) with `rsvg-convert -w 32 -h 32 resources/favicon.svg -o resources/favicon-32x32.png` (`rsvg-convert` comes from Homebrew's `librsvg`).

## License

The [Number Buddies Noncommercial License](LICENSE.md) allows noncommercial use, modification, and sharing of the original game code and assets. Commercial use requires prior written permission from the copyright holder, [codingl2k1](https://github.com/codingl2k1). Third-party dependencies and downloaded speech models are governed by their respective terms.
