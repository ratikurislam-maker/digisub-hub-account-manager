import { tHtml } from "./i18n";

// Bilingual customer help guide. Strings are English source keys;
// Bangla comes from src/locales/bn.ts, English falls back to the source.
const SECTIONS: Array<{ title: string; steps: string[] }> = [
  {
    title: "What is this app?",
    steps: [
      "AI Agent Manager by DigiSub Hub keeps all your Muse accounts in one place.",
      "You can add many Muse accounts and switch between them with one tap — no need to log out and log in again.",
      "It works on both phone and computer. You can copy your accounts from phone to computer with Sync — no server or extra account is needed.",
    ],
  },
  {
    title: "Add a new Muse account",
    steps: [
      "Open My Accounts.",
      "Tap the big Add Muse Account button (or the + button).",
      "Give the account a name you will remember, then tap Save / Add.",
      "Tap the new account and sign in with your Muse email and password.",
      "After sign-in, the account stays saved in the app. Add more accounts the same way.",
    ],
  },
  {
    title: "Switch accounts",
    steps: [
      "Open My Accounts or Chats.",
      "Tap any account name to open it.",
      "Each account keeps its own login, chats and quota. Switching does not log out the other accounts.",
      "The quota bar under an account shows how much usage is left.",
    ],
  },
  {
    title: "Create a group",
    steps: [
      "Open My Accounts.",
      "Tap the + button next to My Groups, or choose New group chat from the + menu.",
      "Write a group name.",
      "Tick the accounts you want in the group, then save.",
      "Open the group and send one message — all accounts in the group will reply.",
    ],
  },
  {
    title: "Sync phone and computer (same Wi-Fi)",
    steps: [
      "Connect the phone and the computer to the same Wi-Fi. This is required — no server is needed.",
      "On the device that already has your accounts, open Sync and choose Same Wi-Fi Sync.",
      "Tap Start sharing. A QR code will appear.",
      "On the other device, open Sync, choose Same Wi-Fi Sync, and tap Scan to sync. Scan the QR code.",
      "Wait a few seconds. Your accounts will appear on the other device, already signed in.",
      "The QR code works for about 3 minutes. If it expires, tap Start sharing again.",
    ],
  },
  {
    title: "Backup file (export / import)",
    steps: [
      "To save a backup: open Sync, choose Backup File, set a password, and tap Export backup.",
      "Keep the backup file and password safe. Anyone with both can open your accounts.",
      "To restore: open Sync, choose Backup File, pick the backup file, enter the password, and tap Decrypt and import.",
      "Use a backup when you change phones, or when phone and computer are not on the same Wi-Fi.",
    ],
  },
  {
    title: "Change language (Bangla / English)",
    steps: [
      "Open Me, then tap বাংলা or English at the top — the whole app changes at once.",
      "You can also change it in Settings, under Language.",
    ],
  },
  {
    title: "Common problems",
    steps: [
      "Login is not working: check your internet, check the email and password, then try again. If Muse asks for a code, enter the code sent to your email.",
      "Sync is not connecting: make sure both devices are on the same Wi-Fi, keep both screens on, and scan a fresh QR code. Turn off VPN or proxy if you use one.",
      "Quota finished: wait for the reset time shown under the account, or switch to another account with quota left.",
      "Account shows signed out: tap the account and sign in again. Your other accounts are not affected.",
    ],
  },
];

export function renderHelpContentHtml(): string {
  return SECTIONS.map(
    (section) => `
      <section class="help-section">
        <h3 class="help-section-title">${tHtml(section.title)}</h3>
        <ol class="help-steps">
          ${section.steps.map((step) => `<li>${tHtml(step)}</li>`).join("")}
        </ol>
      </section>
    `
  ).join("");
}
