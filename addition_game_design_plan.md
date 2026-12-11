# 🎈 Design Plan & Implementation Prompt: Bilingual Voice Addition Game ("Number Buddies")

## 1. Project Overview

* **Target Audience:** 6-year-old child (early elementary math).
* **Primary Platform:** **MacBook Pro (Apple M2 Max)** — served locally in Chrome or Safari with Retina SVG rendering, ProMotion animations, and on-device speech recognition.
* **Core Mechanic:** Add two single-digit numbers ($0\text{–}9 + 0\text{–}9$, resulting in sums from $0$ to $18$).
* **Session Length:** **10-minute gentle play sessions** by default, customizable on the Pre-Game Setup Screen (`5 / 10 / 15 min` or `Unlimited`).
* **Primary Input:** Local voice recognition in **Mandarin Chinese** by default, with an explicit **English** option.
* **Fallback Input:** On-screen number pad and MacBook keyboard support (`Space` for mic, `0–9` + `Enter` to submit a number).
* **Tech Stack:** **HTML5 + Inline SVG + CSS3 + Vanilla JavaScript** with one local Python process running **sherpa-onnx + SenseVoiceSmall INT8** on the Apple Silicon CPU.

## 2. Game Flow, Pre-Game Setup & "Real Game" Polish

Play starts at **Title & Setup**, continues in **Active Gameplay**, and ends at **Session Complete**. **Pause** temporarily suspends gameplay, including the last-question wrap-up.

### 2.1 Pre-Game Title & Setup Screen (Tune Before Playing)

Before jumping into the first equation, the player/parent lands on a cheerful, animated **Title Screen** featuring the bouncing **"Number Buddies"** logo, waving cartoon numbers, and a clean, kid-friendly **Quick Setup Card** (all choices saved automatically to `localStorage`):

* **⏱️ Round Time (Session Length):** Pill selector for `5 min` | `10 min` *(default)* | `15 min` | `∞ Unlimited`.
* **🐢🐇🚀 Game Speed / Pace:**
  * **Relaxed (`🐢`):** Slower, extra-gentle animations, `8s` delay before counting-block hints, longer celebration window (`2.4s`).
  * **Normal (`🐇` — Default):** Balanced pace, `6s` hint delay, `1.8s` celebration window.
  * **Fast (`🚀`):** Snappy transitions, `4s` hint delay, `1.2s` celebration window for confident kids.
* **🎵 Sound & Audio Controls:**
  * Independent **BGM Volume** slider/toggle (`🎵`) and **SFX Volume** slider/toggle (`🔊`).
  * **Voice Read-Aloud (TTS) Toggle (`🗣️`)** optionally reads each new equation aloud in the selected speech language using Web Speech Synthesis, for example *"三加四等于几？"* or *"Three plus four!"*.
* **🌱 Difficulty & Language:**
  * **Difficulty:** `Seedling (Sum 0–10)` vs. `Explorer (Sum 0–18)`.
  * **Speech Language** offers `中文（普通话）` (default) and `English`. The selection sets both the recognizer and the optional read-aloud language. Interface labels remain bilingual.
* **🎤 Live Mic & ASR Status Check** shows `Checking Voice`, `Local Voice Ready`, or `Use Keypad`. **Test Mic** requests microphone permission on demand and uses the same recording and parsing path as a game answer. Show the recognized number or a short retry message in Setup. A successful test confirms that both the microphone and recognizer work.
* **Giant 3D "PLAY! / 开始游戏" Button:** Starts the session, unlocks Web Audio cleanly, and transitions smoothly into the Sunny Meadow stage.

### 2.2 Essential "Real Game" Features (What's Usually Missing)

* **⏸️ Pause & Resume.** Pause dims the stage and freezes the session clock, the final-question grace period, and any pending hint or feedback animation. Cancel mic capture, pending voice requests, and read-aloud when entering Pause. Use the same behavior while the Sticker Book is open. **Resume** returns to the same equation and feedback phase, with the mic idle. Sound adjustments apply immediately and pace changes apply to the next question. **Finish Session** opens the summary, and **Return to Title** goes directly to Setup. Both retain rewards already earned.
* **🧠 Question Generator.** Draw from a shuffled pool of valid ordered pairs for the chosen difficulty, mixing in facts with a `0` or `1` addend. Refill the pool when exhausted and allow each exact pair at most once in a row. Keep scheduled reviews out of the ordinary draw until their turn. When an equation closes after an accepted wrong answer or a **Show Me** reveal, schedule one revisit after three intervening questions. Revisit it only if the session reaches that turn.
* **🛟 Show Me / 告诉我.** Offer the glowing magic wand after three accepted wrong answers on the current equation. The wand reveals the correct answer and highlights the counting blocks. Move to the next equation after the reveal, or to the summary during the final-question wrap-up. Section 5 defines scoring and summary behavior.
* **⌨️ Keyboard and Keypad.** Each on-screen button from `0` through `18` submits its value in one tap. Move focus to the equation area at the start of play. While answering, that area accepts `0–9` to enter up to two digits, `Backspace` to edit, and `Enter` to submit. An out-of-range entry prompts the child to choose a number from `0` to `18`. `Space` toggles the mic when focus is on the equation area. Focused buttons and controls retain their native keys, and a dialog owns the keyboard while open. `Esc` opens or closes Pause during play unless another dialog is open, in which case it closes the topmost dismissible dialog. Keep the keypad and typed input usable during capture or recognition.

## 3. Detailed Visual & Style Design

The art direction blends ***Numberblocks***, ***Bluey***, and modern vector storybook illustrations: soft rounded geometry, joyful saturated colors, chunky outlines, and gentle motion so nothing feels overwhelming. Because everything is inline SVG, it scales with razor-sharp clarity on a MacBook Retina display.

### 3.1 Scene & Environment Design (Layered SVG)

The full-viewport SVG/HTML stage is composed of 4 depth layers to create a warm, playful "Sunny Meadow" world:

1. **Sky & Atmosphere Layer (Back):**
   * **Gradient:** Soft vertical linear gradient from Sky Blue (`#A8E6FF`) at the top to Warm Cream (`#FFF9DB`) near the horizon. As the session approaches its final 2 minutes, the sky subtly warms toward a cozy golden afternoon glow.
   * **Sun:** A smiling cartoon sun in the top-left corner (`#FFD93D`) with slowly rotating rounded sunbeams (20-second CSS spin).
   * **Clouds:** 3–4 plump, overlapping-circle white SVG clouds (`#FFFFFF`, `opacity: 0.9`) drifting lazily across the sky at different speeds (parallax effect).
2. **Rolling Hills & Ground Layer (Mid-back):**
   * Two layered quadratic-curve hills along the bottom 25% of the screen: a lighter mint-green hill (`#B8F2A6`) behind a vibrant grass-green foreground hill (`#7ED957`).
   * Subtle decorative touches: tiny SVG daisies, clovers, and a rainbow arch that blooms across the sky during celebrations.
3. **Equation Stage Layer (Focal Point):**
   * Centered floating **Cloud-Card** so the numbers stand on a soft translucent white pill (`rgba(255, 255, 255, 0.72)` with `backdrop-filter: blur(8px)` and a thick `4px` white border).
   * Layout: `[Number A]  +  [Number B]  =  [Answer Box ?]`
   * Operators (`+` and `=`) are chunky, rounded candy-colored SVGs (`#FF8FAB` for `+`, `#4EA8DE` for `=`) with a subtle 3D bottom drop-shadow.
4. **Interactive HUD Layer (Foreground):**
   * **Top Bar:** Star Jar & Score Counter (left), Streak Rainbow Flame & Gentle Session Progress Pill (center), Music/SFX Toggles (`🎵` / `🔊`), Pause (`⏸️`) & Sticker Book button (right).
   * **Bottom Center:** Oversized tactile **Microphone Button** (`96px × 96px`) styled like a shiny red/coral toy button with a 3D bottom lip (`box-shadow: 0 8px 0 #C92A2A`) that physically depresses when pressed (with a subtle `Space` key hint).

### 3.2 Cartoon Number Character Design (Memorable & Stylish 0–9)

Every digit is an expressive, unforgettable SVG mascot—not plain text. Giving each number a **signature accessory, surface pattern, and personality** helps a 6-year-old instantly recognize and bond with every digit.

* **Shared Base Anatomy:**
  * **Silhouette:** Plump, rounded display proportions (built on `Fredoka` / `Baloo 2` or custom rounded SVG paths).
  * **Outline:** Thick, friendly dark-navy stroke (`#2B2D42`, `stroke-width: 5px`, `stroke-linejoin: round`, `stroke-linecap: round`)—softer and warmer than pure black.
  * **3D Gloss:** A tiny white pill-shaped specular highlight (`opacity: 0.45`) near the top-left curve of each digit for a tactile vinyl-toy feel.
  * **Ground Shadow:** A soft grey oval (`rgba(43, 45, 66, 0.15)`) underneath each number that shrinks and grows as the character bounces.
* **Signature Character Roster (Color + Style + Memory Hook):**
  * **`0` — Cozy Cloud:** Cloud White (`#F8F9FA`) with Sky-Blue cheeks. Styled with a tiny fluffy cloud-tuft on top and a gentle dashed inner ring—round and airy like a zero-filled donut.
  * **`1` — Captain One:** Strawberry Red (`#FF595E`). Stands tall wearing a tiny **golden crown** perched on its tip and a bold vertical racing stripe—the brave #1 leader.
  * **`2` — Swan Dancer:** Tangerine Orange (`#FF924C`). Graceful curved neck accented with a **cute teal bow-tie** at its base and two playful polka dots.
  * **`3` — Sunny Kitty:** Sunny Yellow (`#FFCA3A`). Features two tiny **cat ears** on its top curve and three little freckles on each cheek—silly, bouncy, and bright.
  * **`4` — Sprout Builder:** Apple Green (`#8AC926`). Topped with a **tiny two-leaf sprout** and a subtle checkered pattern—steady and strong.
  * **`5` — Superstar Five:** Ocean Blue (`#1982C4`). Wears cool **yellow star-shaped shades** (or a glowing gold star badge on its belly)—energetic "High-Five!" hero.
  * **`6` — Magic Six:** Grape Purple (`#7B2CBF`). Wears a **tilted mini wizard hat** on its top stem with tiny twinkling star speckles inside its round belly.
  * **`7` — Rainbow Lucky:** Bubblegum Pink (`#FF6B9D`). Features a **3-color mini rainbow stripe** across its top bar and a tiny sparkly lightning-clip—stylish and lucky.
  * **`8` — Super Eight:** Aqua Teal (`#00BBF9`). Wears a **bright coral superhero scarf** tied neatly around its pinched middle waist—instantly memorable hourglass shape.
  * **`9` — Balloon Nine:** Warm Coral (`#FF7F50`). Topped with a **cute daisy flower** on its big round head and soft cream polka dots—warm, tall, and friendly.
  * **Two-Digit Answers (`10–18`):** Rendered as two buddies standing shoulder-to-shoulder in their signature styles (e.g., Captain `1` and Swan `2` celebrating together for `12`).
* **Facial Anatomy & Emotional States:**
  * **Eyes:** Two oversized white ovals with dark pupils and tiny white catchlights. Periodic CSS blink animation every 3–5 seconds.
  * **Rosy Cheeks:** Soft pink ovals (`#FFB3C6`, `opacity: 0.6`) beneath the eyes.
  * **Mouth & State Reactions:**
    * *Idle:* Cute `"u"` smile + gentle breathing bob (`translateY`).
    * *Listening:* Eyes widen slightly and look toward the `?` box; mouth forms an attentive `"o"`.
    * *Correct:* Happy squinting arc-eyes (`^ ^`), big open laugh, joyful jump + spin.
    * *Try Again:* Curious tilted head, gentle side-to-side wiggle, encouraging soft smile (never angry or sad).

### 3.3 Visual Counting Blocks (Math Scaffolding)

Directly beneath Number A and Number B, render a tidy **Ten-Frame** inspired grid (max 5 per row) of matching colored SVG tokens (rounded squares with tiny smiles, stars, or apples):

* `0` shows an empty dotted cloud outline (teaching the concept of zero visually).
* Once per question, the speed-adjusted wait (`8s / 6s / 4s`) triggers a **Counting Hint**. Start the wait when the question first accepts input. Defer an automatic hint due during mic capture, recognition, or read-aloud until that activity ends and the same question still needs an answer. After a wrong answer, cancel any pending automatic hint and start a counting cue when the wrong-answer feedback ends.
* The blocks gently light up one by one from left to right, with soft woodblock notes when SFX are available. The cue can continue while the question accepts input. Stop it when a new answer is submitted or the mic starts. These counting cues preserve first-try credit.

## 4. Result Display & Feedback Animation Choreography

Each accepted answer gets clear on-screen feedback. Lock answer input and apply the outcome and score once before starting the feedback animation. The wrong-answer sequence then reopens the same question for input. A correct answer or **Show Me** advances to the next question or summary after its feedback.

### 4.1 On-Screen Result Reveal (Spoken Answer Bubble)

* **Voice Echo Pill.** For a validated voice answer, pop up a floating speech bubble above the equation with what the game heard, for example `🗣️ "12"` or `🗣️ "十二"`. Use a spring-scale animation (`scale(0.5) → scale(1.1) → scale(1)`).
* **Answer Box Transformation.** For a correct answer or **Show Me**, the `?` box flips or pops into the correct **Cartoon Number Buddy**, such as Captain `1` and Swan `2` for `12`. A valid wrong answer gets the temporary preview described in section 4.3.

### 4.2 Correct Answer Animation ("Joyful Celebration!")

When the submitted number matches $A + B$, use the following Normal-pace timeline.

1. **Elastic Reveal & Golden Halo (`0ms–300ms`):** The `?` box flips with an elastic bounce into the smiling Answer Buddy while a warm golden sunburst ring (`#FFD93D`) radiates behind it.
2. **Character Dance (`150ms–1000ms`):** Number A, Number B, and the Answer Buddy switch to happy `^ ^` eyes and perform a synchronized **squash-and-stretch victory hop** (with a playful 360° spin on the Answer Buddy).
3. **Confetti & Sparkle Burst (`200ms–1400ms`):** 25–35 lightweight SVG confetti shapes burst outward with parabolic gravity, accompanied by a cheerful bilingual banner (**"Awesome! / 太棒了!"**).
4. **Flying Stars to the Star Jar (`500ms–1200ms`):** `+2` or `+1` glowing golden SVG stars arc smoothly up to the **Star Jar** in the top-left corner, making the jar jiggle and sparkle on impact. The counter reflects the awarded total by the time the stars land.
5. **Transition at `1800ms`.** Scale the start time and duration of each animation and sound cue by `4/3` for Relaxed or `2/3` for Fast. Confetti ends at about `933ms` in Fast, with a transition at `1200ms` to the next equation or the summary. Keep interactive milestone decorations in the HUD so they can be enjoyed while play continues.

### 4.3 Incorrect Answer Animation ("Gentle Try-Again")

When a valid submitted number differs from $A + B$, use this gentle feedback sequence.

1. **Show the Submitted Number (`0ms–250ms`):** The `?` box briefly morphs into a soft translucent **Cloud-Ghost** version of the submitted number, inside a soft coral dashed border.
2. **Playful Jelly Wobble (`200ms–600ms`):** The Answer Box does a gentle rubbery **jelly-wiggle** (never a harsh shake) with a cute soft "boing" sound while Number A and B tilt their heads curiously.
3. **Return to the Question (`600ms`).** The Cloud-Ghost puffs away and the `?` returns. Show **"Almost! Let's count! / 差一点点，数一数！"**, accept input again, and start the counting cue. At this point, offer **Show Me** if the third wrong answer triggered it.

If voice recognition gives no accepted number, keep the equation visible and offer **"Say the number again or choose it below. / 再说一次，或在下面选一个数字。"**. This is a neutral retry with no wrong-answer animation or score change. A **Show Me** reveal uses the correct Answer Buddy and counting blocks for the selected pace's feedback window.

### 4.4 Accessible Feedback

Honor `prefers-reduced-motion` with a still background, static buddies, and a simple answer reveal and highlight. Show the same answer, counting cues, praise, and awarded stars in text for the full feedback window. Provide text equivalents for SVG equations and labels for icon-only controls. Give every interactive control a visible focus indicator. Use a polite live region for the equation and feedback, and move focus into and back out of dialogs.

## 5. Score, Reward & 10-Minute Session System

Designed specifically for a 6-year-old: **100% positive reinforcement**, zero game-overs, healthy screen-time boundaries, and tangible visual rewards.

### 5.1 10-Minute Session Pacing ("Sunny Adventure Timer")

* **Default Duration:** **10 minutes** per play session (tunable on the Pre-Game Setup Screen: `5 / 10 / 15 min` or `Unlimited`).
* **Sunny Progress Bar.** Start counting elapsed play time when the first equation accepts input. The top HUD shows a sliding sun and a subtle `MM:SS` readout. In Unlimited mode, show `∞` and use **Finish Session** in the Pause menu to open the summary.
* **Last question.** At `00:00`, keep the current equation and stop generating questions. If it is already solved or revealed, let its feedback finish and open the summary. Otherwise, immediately offer **Show Me / 告诉我** and **Finish / 结束**, with a 15-second grace period that allows the child to keep answering.
* **End of the grace period.** At the deadline, stop accepting new attempts. Let any active recording or recognition request finish within its normal timeouts. A correct answer gets its full celebration. If the equation is still open, reveal the answer with counting blocks and open the summary after the reveal. From the wrap-up controls, **Show Me** starts that reveal immediately and **Finish** opens the summary immediately. Both cancel pending voice work.
* **Session Summary.** The **"Adventure Complete! / 今日大冒险完成！"** card shows questions solved, questions revealed with help, Stars earned, best Rainbow Streak, and new Stickers unlocked. An unanswered equation closed with **Finish** counts toward neither solved nor revealed. Include **"Great job! Time to rest your eyes! / 做得真棒！休息一下眼睛吧！"** and the **Play Another Round** and **Back to Title** buttons. Check for expiry before opening each new question, including after feedback or a resume.

### 5.2 Core Scoring Mechanics & Milestones

* **Stars.** Award `+2` when the first accepted answer is correct, including after a timed counting hint or neutral voice retry. Award `+1` for a correct answer after one or more accepted wrong answers. A reveal earns zero stars and increments the revealed count.
* **Rainbow Streak.** A first-try correct answer advances the streak. A valid wrong answer or a reveal resets it. Keep the highest streak for the summary. Trigger a rainbow at 3 and a golden aura at 5.
* **Star Jar.** The jar tracks the current session's stars. Each time the total reaches or crosses a multiple of 5, including `4 → 6`, celebrate with an SVG rocket or balloons to pop.
* **Sticker Book.** Persist lifetime stars and unlocked sticker IDs in `localStorage` when stars are awarded. Each multiple of 10 reached or crossed, including `9 → 11`, unlocks the next SVG sticker in catalog order until the book is full. The collection can include a dinosaur, unicorn, rocket, cat, ice cream, and rainbow. Keep counting lifetime stars once the book is full. A new session resets the jar and current streak and starts with the saved collection.

## 6. Audio, Melodious BGM & Complete Sound Effects (SFX) Design

Synthesize BGM and sound effects with the **Web Audio API** in **C major pentatonic** (`C, D, E, G, A`). The optional read-aloud uses a local browser speech synthesis voice for the selected language when one is available. The equation is always available on screen.

### 6.1 Melodious Background Music (BGM) & Auto-Ducking

* Soft **kalimba / marimba / music-box** plucks use low-pass filtered sine and triangle waves at `88–94 BPM`. A steady bass pulse and offbeat chords support the melody. Music defaults to `18%` and can be adjusted with the Pre-Game Setup volume slider.
* **Auto-Ducking.** Fade BGM down to `0%` over `150ms` before capture or read-aloud. When the child starts the mic, stop read-aloud and any counting cue, play the mic-start cue, and wait until both the fade and the cue finish. Show **Listening** when recording begins. Mute game SFX throughout capture. Close capture before the mic-stop cue and fade BGM back up over `400ms` once capture and read-aloud are both idle and neither is queued.

### 6.2 Complete Sound Effects (SFX) Cue Map

| Game Event / Animation | Sound Effect Design (Web Audio API) |
| :--- | :--- |
| **New Round — Numbers Hopping In** | Two staggered upward **"boop-boop!"** sine pitch-bends (`C4 -> G4`, `D4 -> A4`) synced with their landing bounce. |
| **Number Buddy Idle Tap / Poke** | Playful rubbery **"bloop!"** chime when clicked. |
| **Mic Start / Stop** | Ascending **"ding-up"** (`G4 -> C5`) on start; soft **"click-down"** (`E4 -> C4`) on stop. |
| **Voice Echo Speech Bubble Pop** | Crisp, airy **"bubble-pop!"** when `🗣️ "12"` springs onto screen. |
| **Answer Box 3D Flip / Result Reveal** | Light magical **"whoosh-pop"** right as the Answer Buddy appears. |
| **Correct Answer — Celebration & Hop** | Bright C-major marimba arpeggio (`C5 -> E5 -> G5 -> C6`) + synchronized soft **"boing-hop"**. |
| **Confetti Burst** | Gentle papery **"pop-flutter"** as confetti launches. |
| **Flying Stars Landing in Star Jar** | Soft ascending **"whoosh"** + crystal **"tink-tink!"** glass-bell clinks (`E6`, `G6`). |
| **Incorrect Answer — Cloud-Ghost & Wiggle** | Cute, gentle rubbery **"wobble-boing"** (never harsh) + tiny airy **"poof"** when it vanishes. |
| **Counting Blocks Hint Pulse** | Ascending **kalimba/woodblock notes** (`C5, D5, E5, G5, A5...`) playing one note per pulsing block. |
| **Streaks, Balloons, Stickers & Session End** | Harp glissando for 3/5 streaks; rising-pitch **"pop!"** for celebration balloons; treasure-box chime for sticker unlocks; cozy music-box finale fanfare for session completion. |
| **UI, Setup & Number Pad Taps** | Soft wooden **"tok"** marimba tap. |

## 7. Technical Architecture & Local Mandarin ASR

### 7.1 Deployment and Readiness

* **Engine and model.** Use `sherpa-onnx==2.0.4` with CPython 3.12 on Apple Silicon and the CPU provider. Use `model.int8.onnx` and `tokens.txt` from the [SenseVoiceSmall INT8 model archive](https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2). The model supports forced `zh` and `en` decoding with the same files. [Model documentation](https://k2-fsa.github.io/sherpa/onnx/sense-voice/pretrained.html)
* **Launch.** Use `uv run serve.py` from the project directory. Bind the single process to `127.0.0.1:8000` and serve both `index.html` and the ASR routes at that origin. The launcher declares its pinned Python dependency inline and caches the pinned model on first use. Once Python, the package, and the model are cached, `uv run --offline serve.py` starts the same server offline.
* **Readiness.** Serve the game while the model downloads or loads. Warm Mandarin at startup and initialize English when first selected. Have `GET /asr/status?language=zh` or `?language=en` report `loading`, `ready`, or `unavailable` for the selected recognizer. Map those states to the Setup status pill. A failed model load, denied microphone permission, or missing microphone leaves the game playable through the keypad and keyboard. All speech recognition runs in the local server.

### 7.2 Capture and Answer Handling

* **Capture.** Record after the audio cues in section 6.1. Stop on a second press, after 600 ms of trailing silence once speech has started, or after 5 seconds of recording. Release the mic tracks when recording ends. If capture ends without detected speech, prompt a neutral retry.
* **Request.** Convert browser audio to mono and resample it to 16 kHz. POST the raw PCM16 WAV as `audio/wav` to same-origin `/asr?language=zh` or `/asr?language=en`. Default to `zh` when the language is omitted. The server validates the WAV format and 5-second clip limit, checks for silence, and pads clips containing speech by 100 ms at each end before inference. Return `{"text": "..."}` on success, with an empty string for silence. Apply a 3-second client request timeout. Process the audio in memory and discard it when the request finishes.
* **Attempt ownership.** Associate each mic action with its question and capture attempt, or with the specific Setup mic test. Stop tracks and invalidate pending work on Pause, navigation, **Show Me**, **Finish**, or an accepted keypad or keyboard answer. Ignore callbacks whose attempt or question is no longer current, including late microphone permission results. Only accept answers while the question is open for input, and commit scoring exactly once per accepted submission.
* **Whole-answer parser.** Normalize Unicode width, surrounding whitespace, case, and trailing transcription punctuation. Match the entire remaining text against an explicit list of numbers from `0` through `18`. Accept Arabic digits in both modes, Chinese forms in Mandarin mode (including `零`, `〇`, `两`, and `幺`), and English number words and standalone homophones in English mode (including `to`, `too`, `for`, `ate`, `won`, and `tree`). Match a transcript independently of the expected sum.
* **Examples.** In Mandarin, `１２。` and `十二` both produce `12`. In English, `Twelve!` produces `12` and `too` produces `2`. Silence, `不是十二`, `two or four`, `2.5`, `-2`, and `19` produce no accepted answer. An empty or unrecognized transcript or failed request gives the neutral retry in section 4.3. Only an accepted number can count as a wrong answer.

### 7.3 Verification Before Calling the Game Complete

Run the following checks through the normal game flow. On the target M2 Max, test all values from `0` to `18` with live mic input in Mandarin and English in Chrome and Safari. Include the intended child's speech, short Mandarin answers such as `一` and `八`, quiet input, silence, and game audio playing through the speakers. Record exact-number recognition and false accepts for each language, plus median and 95th-percentile time from speech end to visible feedback. Use these live results to set accuracy and response-time targets for the game.

| Check | Expected result |
| :--- | :--- |
| Model missing or microphone denied | Setup explains the voice state and the child can finish a round with the keypad or keyboard. |
| Silence or ambiguous speech, then a correct number after a timed hint | The voice retry stays neutral. The correct first accepted answer earns 2 stars and advances the streak. |
| Three valid wrong answers followed by **Show Me** | Reveal the answer for zero stars, increment the revealed count, and repeat the equation after three intervening questions if the round continues. |
| Keypad answer while ASR is pending | Score the keypad submission once. Cancel pending ASR and ignore any late result. |
| Pause while recording, recognizing, or celebrating | Input work is canceled and gameplay timers freeze. Resume keeps the same equation or resumes its feedback without awarding stars twice. |
| Time expires during recognition or feedback, or when the child stops answering | The game opens no new question. A pending answer can settle. **Show Me**, **Finish**, and the grace-period deadline all lead to one summary with the appropriate counts. |
| Session stars go from `4 → 6` and lifetime stars from `9 → 11` | The jar celebrates and exactly one sticker unlocks. Starting another round resets the jar and keeps the sticker. |
| Fast pace, reduced motion, and keyboard-only play | Fast feedback finishes before the next equation. Reduced motion preserves the answer and feedback. Space and Enter activate the focused control normally, and the keypad remains keyboard-accessible. |

## 8. Ready-to-Use Implementation Prompt

*Use the prompt below with this full plan.*

> Build Number Buddies from sections 1–7 of this plan. Use a single HTML5 + Inline SVG + Vanilla JS frontend and one local ASR launcher for a 6-year-old playing in Chrome or Safari on a **MacBook Pro (M2 Max)**.
>
> **Requirements:**
> 1. **Pre-Game Title & Setup Screen (Tune Before Playing):**
>    - Open on an animated Title Screen with waving Number Buddies and a clean Setup Card (persisted in `localStorage`) allowing the player/parent to tune:
>      - **Round Time:** `5 min` | `10 min` (default) | `15 min` | `Unlimited`.
>      - **Game Speed:** `🐢 Relaxed` (8s hint delay, 2.4s celebration) | `🐇 Normal` (6s / 1.8s) | `🚀 Fast` (4s / 1.2s).
>      - **Sound Controls:** BGM volume slider/toggle, SFX volume slider/toggle, and optional Voice Read-Aloud (TTS) toggle.
>      - **Difficulty & Speech Language** offer `Seedling (Sum 0–10)` or `Explorer (Sum 0–18)`, with `中文（普通话）` as the default speech language and `English` as an option.
>      - **Mic & ASR Status Pill** shows `Checking Voice`, `Local Voice Ready`, or `Use Keypad`, with a **Test Mic** button and a giant 3D **"PLAY! / 开始游戏"** button.
> 2. **Real-Game Flow & Polish:**
>    - **Pause Menu (`⏸️` / `Esc`).** Freeze play timers and feedback, cancel pending voice work, and offer **Resume**, sound and pace controls, **Finish Session**, and **Return to Title**.
>    - **Question Generator.** Avoid consecutive repeats of an exact equation. Revisit equations closed after a wrong answer or a reveal after three intervening questions. Offer **Show Me / 告诉我** after three accepted wrong answers.
>    - **Input and accessibility.** Support the `0–18` keypad, typed answers, and mic shortcuts. Preserve native key behavior for focused controls, provide visible focus and text equivalents, and use reduced-motion feedback when requested by the OS.
> 3. **Layered Cartoon Scene & Memorable Number Buddies (`0–9` & `10–18`):**
>    - Crisp Retina "Sunny Meadow" SVG background (sky gradient that warms in the final 2 minutes, smiling spinning sun, drifting clouds, rolling hills, translucent equation Cloud-Card).
>    - Render `0–9` as expressive, plump SVG mascots with thick `#2B2D42` outlines, gloss highlights, blinking eyes, rosy cheeks, and signature styles: `0` (Cloud White + tuft), `1` (Strawberry Red + golden crown), `2` (Tangerine + teal bow-tie), `3` (Sunny Yellow + cat ears), `4` (Apple Green + two-leaf sprout), `5` (Ocean Blue + star shades/badge), `6` (Grape Purple + wizard hat), `7` (Bubblegum Pink + rainbow stripe), `8` (Aqua Teal + coral waist scarf), `9` (Warm Coral + daisy flower). Render `10–18` as two buddies side-by-side, with 5-per-row colored counting blocks underneath that pulse one-by-one as a visual hint.
> 4. **Result Display & Feedback Animations:**
>    - Show a Voice Echo bubble for a validated spoken number. A correct answer or **Show Me** reveals the actual Answer Buddy. Audio or recognition failures get a neutral retry and leave the score and streak intact.
>    - **Correct.** Run the golden halo, character dance, confetti, bilingual praise, and flying stars on the scaled timeline in section 4. End feedback before the next question.
>    - **Wrong.** Show the submitted number in the Cloud-Ghost preview, then restore the same equation and start its counting cue.
> 5. **Score, Rewards & 10-Minute Session Wrap-Up:**
>    - Award 2 stars for a first accepted answer that is correct, 1 after a valid wrong answer, and 0 for a reveal. Timed hints preserve first-try credit. Celebrate each 5-star session threshold reached or crossed and unlock the next sticker at each 10-star lifetime threshold reached or crossed until the book is full.
>    - At expiry, keep the last equation and offer **Show Me** and **Finish** with the 15-second grace period in section 5. Let in-flight voice or feedback settle within its normal limits. Follow the summary rules for solved, revealed, and unanswered questions.
> 6. **Melodious BGM & Complete SFX (Web Audio API):**
>    - Soft C-Major Pentatonic kalimba/marimba looping BGM (~90 BPM, low default volume) that smoothly **auto-ducks to `0%` (150ms)** before mic capture or TTS. Finish the mic-start cue and TTS before capture, and mute game SFX during capture.
>    - Musical C-Major Pentatonic SFX for every event: numbers hopping in (`boop-boop`), buddy tap (`bloop`), mic start/stop, speech bubble pop, 3D result flip, correct arpeggio + hop + confetti + flying star glass-bell `tink-tink`, incorrect `wobble-boing` + `poof`, ascending kalimba notes per pulsing counting block, streak glissando, balloon pops, sticker chime, session-end music-box fanfare, and soft wooden UI taps.
> 7. **Local Mandarin and English Voice Input**
>    - Use `sherpa-onnx` with SenseVoiceSmall INT8 and serve the frontend and local ASR on the loopback origin. Apply the capture limits, status and request contracts, attempt cancellation, and whole-answer parser in section 7. Verify normal play and the listed failure cases on the target Mac.
> 8. **Deliverables** include a self-contained `index.html`, one `serve.py` launcher for the frontend and local ASR, and a short `README.md` covering uv installation, first-run model download, and the `uv run serve.py` launch command.
