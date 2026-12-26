import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Terms of Use · Level 29 · Blood in the Bayou',
  description: 'Terms of use for Level 29 Entertainment — Blood in the Bayou.',
}

const terms = [
  'Blood in the Bayou is a work of fiction intended for mature players (17+ on Google Play / 18+ on the App Store). It depicts stylized action, violence, simulated casino games, alcohol, and mature themes.',
  'The web edition at bloodinthebayougame.com is provided free to play. All casino mini-games, shops, and currency in the game use strictly virtual, fictional in-game money. Nothing in the game can be wagered for, exchanged for, or redeemed for real money, prizes, or anything of monetary value.',
  'Optional cloud saves and online community accounts are powered by Supabase. You are responsible for keeping your login credentials secure and may request account deletion at any time by emailing admin@level29ent.com.',
  'In multiplayer sessions, play respectfully. Harassment, hate speech, cheating, or abusive player names may result in removal from sessions.',
  'Mobile builds may display consent-gated advertisements via Google AdMob. By using the game, you agree not to tamper with ad delivery or reverse-engineer protected services.',
  'The game is provided "as is" without warranties of any kind. Level 29 Entertainment may update, balance, or modify features at any time.',
  'All Level 29 Entertainment names, logos, original characters, scripts, 3D assets, and music belong to Level 29 Entertainment and their respective owners and may not be copied, redistributed, or resold without permission.',
]

export default function TermsPage() {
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
            <h1 className="text-3xl font-bold text-white text-balance">Terms of Use</h1>
            <p className="mt-1 text-sm text-neutral-400">
              Blood in the Bayou (bloodinthebayougame.com) · Last updated December 2026
            </p>
          </div>
        </header>

        <ol className="mt-8 flex list-decimal flex-col gap-4 pl-5 leading-relaxed text-neutral-300">
          {terms.map((t) => (
            <li key={t} className="text-pretty">{t}</li>
          ))}
        </ol>

        <p className="mt-8 rounded-lg border border-neutral-800 bg-neutral-900/60 p-4 text-neutral-300">
          Operated by Level 29 Entertainment, Houston, TX (
          <a className="text-amber-300 underline" href="https://level29ent.com" target="_blank" rel="noreferrer">
            level29ent.com
          </a>
          ). Questions? Email{' '}
          <a className="text-amber-300 underline" href="mailto:admin@level29ent.com">
            admin@level29ent.com
          </a>
          .
        </p>

        <nav className="mt-10 flex flex-wrap gap-5 border-t border-neutral-800 pt-6 text-sm">
          <Link className="text-amber-300 underline" href="/">Back to Game</Link>
          <Link className="text-amber-300 underline" href="/privacy">Privacy Policy</Link>
          <a className="text-neutral-400 underline" href="https://level29ent.com" target="_blank" rel="noreferrer">
            level29ent.com
          </a>
        </nav>
      </div>
    </main>
  )
}
