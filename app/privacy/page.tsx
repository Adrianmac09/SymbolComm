import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <article data-screen="privacy" className="card max-w-3xl space-y-4">
      <h1 className="text-3xl font-extrabold">Privacy</h1>
      <p>
        SymbolComm keeps information on the device you are using. It does not have an account, a server, or a database.
      </p>
      <h2 className="text-xl font-extrabold">What stays on this device</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li>The parent PIN is stored only as a salted hash in this browser&apos;s localStorage. SymbolComm does not know the PIN.</li>
        <li>Symbol choices, custom photos, voice settings, and learning progress stay in localStorage on this device.</li>
        <li>Custom photos are resized in the browser and are not uploaded.</li>
      </ul>
      <h2 className="text-xl font-extrabold">What the app does not do</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li>No analytics, advertising, or tracking tools.</li>
        <li>No account and no sign-in.</li>
        <li>No requests that send a child&apos;s words, photos, or progress to SymbolComm or to another service.</li>
        <li>
          Spoken messages use an on-device voice only. If this browser has no on-device voice, the words stay on the screen and are not sent to an online voice.
        </li>
      </ul>
      <h2 className="text-xl font-extrabold">Install and offline use</h2>
      <p>
        After a production visit, a service worker can store the app shell and symbols on the device so the board can open offline. That cache stays on the device.
      </p>
      <h2 className="text-xl font-extrabold">Sharing a device</h2>
      <p>
        Anyone who can open this browser profile can open the board and the saved progress. The parent PIN is a simple gate for the settings screen. It is not encryption. Use a device and browser profile you trust. Clearing site data removes the board and the PIN.
      </p>
      <p className="font-bold">
        SymbolComm is a communication and learning tool. It is not a medical device and it is not medical advice.
      </p>
      <p>
        This project is published at{" "}
        <a className="font-bold text-sc-primary" href="https://github.com/Adrianmac09/SymbolComm">
          github.com/Adrianmac09/SymbolComm
        </a>
        .
      </p>
      <Link className="btn btn-secondary" href="/dashboard">
        Back to the board
      </Link>
    </article>
  );
}
