import Link from 'next/link'; export default function Page() {
  return (
    <main className="min-h-screen bg-[#0b0e10] text-[#e8e6da]"><div className="h-screen w-full">
      <iframe
        src="/game/play.html?v=mobile-opt-1"
        title="Level 29 · Blood in the Bayou"
        className="h-full w-full border-0"
        allow="autoplay; fullscreen; gamepad"
        allowFullScreen
      />
    </div><footer className="mx-auto max-w-3xl px-4 py-10 sm:px-8"><h2 className="text-xl font-black">Blood in the Bayou</h2><p className="mt-3 text-sm leading-6 text-white/70">Blood in the Bayou is a first-person open-world survival game from Level 29 Entertainment. Explore a Gulf Coast city overrun by the undead, take on jobs, and uncover what happened to the city. Play it free in your browser, right here on this page.</p><p className="mt-6 text-sm"><Link className="underline" href="/about">About the game</Link>{' · '}<Link className="underline" href="/privacy">Privacy Policy</Link>{' · '}<Link className="underline" href="/terms">Terms</Link>{' · '}<a className="underline" href="mailto:info@level29ent.com">info@level29ent.com</a>{' · '}<Link className="underline" href="https://level29ent.com">Level 29 Entertainment</Link></p></footer></main>
  )
}
