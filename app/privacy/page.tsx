import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Privacy Policy · Level 29 · Blood in the Bayou',
  description: 'How Level 29 Entertainment handles data in Blood in the Bayou on web, iOS, and Android.',
}

const sections = [
  {
    h: 'Local Game Progress',
    p: 'Blood in the Bayou saves your campaign progress (fictional cash, unlocks, missions, best scores, and settings) locally on your device using browser or app storage. You can play the free web build without creating an account or providing your name, email, location, contacts, or photos.',
  },
  {
    h: 'Optional Supabase Email Accounts & Cloud Saves',
    p: 'If you choose to sign in to Online Community or enable Cloud Backups, we use Supabase to authenticate your email address and store your private cloud save snapshots and community profile. Cloud backups are opt-in and only uploaded when you request them. Clearing browser storage removes local progress only; to delete your cloud backup or request permanent deletion of your Supabase Auth account and associated data, use the in-app Cloud Save deletion option or email admin@level29ent.com.',
  },
  {
    h: 'Multiplayer Sessions',
    p: 'When you join an online multiplayer session, your chosen display name, avatar state, position, and in-game actions are relayed to other players in that session so gameplay can sync. Session telemetry is not retained after the session ends.',
  },
  {
    h: 'Analytics',
    p: 'On the web, we use privacy-friendly, cookieless analytics (Vercel Analytics) to measure aggregate traffic, detect errors, and improve performance. It does not identify you personally.',
  },
  {
    h: 'Mobile Builds: Zero Third-Party Ads or Ad Tracking (0 AD_ID)',
    p: 'Blood in the Bayou mobile builds do not serve third-party ads and do not request Android Advertising ID (AD_ID) or cross-app ad tracking permissions. Optional cosmetic gear and supporter packs are handled directly through Google Play Billing with zero pay-to-win walls; all gameplay modes, crafting, upgrades, Endless Bayou Survival, and all three endings are 100% playable free.',
  },
  {
    h: 'Advertising on the Web Version', p: 'The web version of Blood in the Bayou at bloodinthebayougame.com may show ads served by Google (Google AdSense). Google uses cookies, including the DoubleClick cookie, to serve ads based on your prior visits to this site or other websites. You can opt out of personalised advertising by visiting Google Ads Settings at https://www.google.com/settings/ads, or opt out of a third-party vendor use of cookies for personalised advertising by visiting https://www.aboutads.info/choices. The mobile builds of the game do not serve third-party ads.', }, { h: 'Optional Google Play Games Services',
    p: 'If you choose to sign in to Google Play Games Services, your Endless Bayou Survival wave records, speedrun times, and achievement unlocks sync with your Play Games profile under Google\'s privacy policy. You can play completely offline without signing in.',
  },
  {
    h: 'Virtual Currency & Casino Gameplay',
    p: 'All casino games, shops, and cash in Blood in the Bayou use strictly virtual, fictional in-game currency. No real money can be wagered, won, traded, or withdrawn.',
  },
  {
    h: 'Age Requirement',
    p: 'Blood in the Bayou is intended for mature audiences (17+ on Google Play / 18+ on the App Store). We do not knowingly collect personal information from children.',
  },
]

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#0b0e10] px-6 py-12 text-neutral-200">
      <div className="mx-auto max-w-2xl">
        <header className="flex items-center gap-4 border-b border-neutral-800 pb-6">
          <img
            src="/images/level29-logo.png"
            alt="Level 29 Entertainment"
            className="h-14 w-14 rounded object-contain"
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
              Level 29 Entertainment · Houston, TX
            </p>
            <h1 className="text-3xl font-bold text-white text-balance">Privacy Policy</h1>
            <p className="mt-1 text-sm text-neutral-400">
              Blood in the Bayou (bloodinthebayougame.com) · Last updated December 2026
            </p>
          </div>
        </header>

        <div className="mt-8 flex flex-col gap-6">
          {sections.map((s) => (
            <section key={s.h}>
              <h2 className="text-lg font-semibold text-white">{s.h}</h2>
              <p className="mt-1 leading-relaxed text-neutral-300 text-pretty">{s.p}</p>
            </section>
          ))}

          <section className="rounded-lg border border-neutral-800 bg-neutral-900/60 p-4">
            <h2 className="text-lg font-semibold text-white">Contact &amp; Data Deletion Requests</h2>
            <p className="mt-1 leading-relaxed text-neutral-300">
              Operated by Level 29 Entertainment, Houston, TX (
              <a className="text-amber-300 underline" href="https://level29ent.com" target="_blank" rel="noreferrer">
                level29ent.com
              </a>
              ). For privacy questions or account/data deletion requests, email{' '}
              <a className="text-amber-300 underline" href="mailto:admin@level29ent.com">
                admin@level29ent.com
              </a>
              .
            </p>
          </section>
        </div>

        <nav className="mt-10 flex flex-wrap gap-5 border-t border-neutral-800 pt-6 text-sm">
          <Link className="text-amber-300 underline" href="/">Back to Game</Link>
          <Link className="text-amber-300 underline" href="/terms">Terms of Use</Link>
          <a className="text-neutral-400 underline" href="https://level29ent.com" target="_blank" rel="noreferrer">
            level29ent.com
          </a>
        </nav>
      </div>
    </main>
  )
}
