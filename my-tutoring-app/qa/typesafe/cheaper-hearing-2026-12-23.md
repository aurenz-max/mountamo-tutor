# Hearing without GPT-6.3 Astra: 2026-12-23

Chris ruled Astra out on price. GPT-6 Luna, GPT-6.1 Terra and GPT-6.2 Sol refuse sound (400, tried today). GPT-Audio 1.5 is what is left
that this setup can call. Realtime mini was not tested: it needs a live connection the cloud container cannot open.

Clips: Windows computer voices, adult. Not children. One run each.

| job | GPT-Audio 1.5 | cost | time |
|---|---|---|---|
| one word, blind (40 clips) | 37 right; 2 wrong words heard as the right one (0.55, 0.65); no right word called a mistake | $0.0015 | 1.2 s |
| one letter, blind (56 clips, 2026-12-22) | 30 right; 12 of 34 right sounds would be named a mistake at 0.6 | $0.0020 | 1.1 s |
| soft, ordinary or loud (16 speech clips, 1 noise clip) | 16 ordinary clips right; white noise read as loud at 0.8 | $0.0013 | 1.1 s |
| told the word, did she say it (18 clips) | 17 right; "hat" passed as "cat" once, marked certain | about $0.003 | 1.4 s |

What the app does now:

- **Words:** heard by GPT-Audio 1.5. "She said the right word" needs 0.7; a miss needs 0.5.
- **Single letters, sounds and names:** no clip is sent. The transcript reading stands, as it did when a clip was unsure.
- **Soft or loud voice:** GPT-Audio 1.5. No whisper or shout was tested, and a noisy room may pass as loud.
- **Reading Repair:** both transcriptions run on GPT-Audio 1.5. Two sentence clips were transcribed exactly.
- **Told-the-word judge:** only the Voice Studio bench uses it.

Astra on the same jobs (2026-12-22): 71 of 72 words by reading, 33 of 44 letters, 26 of 27 voice clips; a letter check cost $0.0064.
