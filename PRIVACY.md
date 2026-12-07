# Privacy

SymbolComm keeps information on the device you are using. It does not have an account, a server, or a database.

## What stays on this device

- The parent PIN is stored only as a salted hash in this browser's localStorage. SymbolComm does not know the PIN.
- Symbol choices, custom photos, voice settings, and learning progress stay in localStorage on this device.
- Custom photos are resized in the browser and are not uploaded.

## What the app does not do

- No analytics, advertising, or tracking tools.
- No account and no sign-in.
- No requests that send a child's words, photos, or progress to SymbolComm or to another service.
- Spoken messages use an on-device voice only. If this browser has no on-device voice, the words stay on the screen and are not sent to an online voice.

## Install and offline use

After a production visit, a service worker can store the app shell and symbols on the device so the board can open offline. That cache stays on the device.

## Sharing a device

Anyone who can open this browser profile can open the board and the saved progress. The parent PIN is a simple gate for the settings screen. It is not encryption. Use a device and browser profile you trust. Clearing site data removes the board and the PIN.

SymbolComm is a communication and learning tool. It is not a medical device and it is not medical advice.

This project is published at [github.com/Adrianmac09/SymbolComm](https://github.com/Adrianmac09/SymbolComm).
