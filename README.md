# SymbolComm

SymbolComm is a symbol board for children. It helps them ask for things, answer questions, and comment with pictures. It is a communication and learning tool, inspired by published picture-exchange approaches.

It is not a medical device and it is not medical advice. Use it with guidance from the caregivers and specialists who support the child.

Progress, photos, and the parent PIN stay in the browser. There is no account and no server.

Repository: [github.com/Adrianmac09/SymbolComm](https://github.com/Adrianmac09/SymbolComm)

## Features

- **Board** (`/dashboard`): category grids, search, My Symbols, and a stage overview. Sound plays only after a tap.
- **Message builder** (`/builder`): tap or drag symbols onto a sentence strip. Beginner holds 2 symbols, intermediate 4, and advanced 6. Advanced can add a typed word. Speak uses an on-device voice only, then a short reward.
- **Learning stages** (`/modules`): six picture-exchange-style stages (exchange, distance, choosing, sentences, answers, comments). A stage is mastered at 80% over 5 tries, which opens the next one.
- **Parent area** (`/admin`): a caregiver question, then a PIN the parent creates on first visit. The PIN is stored as a salted hash. Parents can add photos, set level, symbol size, theme, language, and voice speed and pitch, and export progress.
- English and Spanish labels, dark mode, adjustable symbol size, and a calm high-contrast palette.
- Installable PWA. A production build caches the app shell and symbols for offline use.

The starter set has 95 symbols. The pictures on the default board are a custom SymbolComm set in `public/symbols/custom/`.

## Screenshots

### Board

![SymbolComm board on a phone, with the custom want and more symbols](docs/screenshots/board-phone.png)

![SymbolComm board on a tablet, with the custom core symbols](docs/screenshots/board-tablet.png)

### Message builder

![Sentence strip with want and eat, and the Speak result shown on screen](docs/screenshots/builder.png)

### Learning stages

![Six communication stages, with later stages closed until the previous one is mastered](docs/screenshots/modules.png)

### Parent area

![Parent settings for level, symbol size, theme, and language after a PIN is created](docs/screenshots/admin.png)

## Run locally

```bash
git clone https://github.com/Adrianmac09/SymbolComm.git
cd SymbolComm
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run lint
npm run build
npm start
```

## Deploy to Vercel

1. Push the repository to GitHub at [Adrianmac09/SymbolComm](https://github.com/Adrianmac09/SymbolComm).
2. Import it at [vercel.com/new](https://vercel.com/new).
3. Leave the framework preset as Next.js. No environment variables are required.
4. Deploy.

The first visit in production lets the service worker cache the pages and symbols. After that, the board can open offline. Saved boards already live in `localStorage`, so they remain on that device either way.

## Privacy

See [PRIVACY.md](PRIVACY.md). SymbolComm does not send a child's words, photos, or progress anywhere. There are no analytics or trackers. Speech uses an on-device voice only. If the browser has no on-device voice, the words stay on the screen.

## Symbols and licenses

The application code is [MIT](LICENSE).

The default pictures are a custom SymbolComm set in `public/symbols/custom/` (95 WebP files, one per symbol id).

TODO: Confirm the image generator's terms before adding a license or ownership claim for the pictures in `public/symbols/custom/`. Do not treat those files as MIT until that is settled.

Parent photos added in the app stay on the device and are not part of this repository.

## Limitations

- The parent PIN is a local gate. It is not encryption. Anyone with the browser profile can read `localStorage`.
- There is no starter PIN. The parent creates one on the first visit to `/admin`, after a short caregiver question.
- Speak does not call an online voice. Browsers without an on-device voice show the sentence instead.
- Offline page caching is registered in production builds, after one online visit. `npm run dev` does not install the service worker.
- Boards do not sync between devices.
- SymbolComm does not assess or instruct a plan of support. It is not a medical device and it is not medical advice.
