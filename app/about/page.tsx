import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'About Blood in the Bayou | Level 29',
  description: 'About Blood in the Bayou, a first-person open-world survival game from Level 29 Entertainment: the story, the chapters, how to play, and how to contact us.',
}

const sections = [
  {
    h: 'About the game',
    p: 'Blood in the Bayou is a first-person open-world survival game from Level 29 Entertainment. You explore a Gulf Coast city overrun by the undead, take on jobs, fight to survive, and uncover what happened to the city. The game is free to play in your browser at bloodinthebayougame.com, and it is also available as a mobile app.',
  },
  {
    h: 'The story',
    p: 'Before the outbreak, meet Sam Butcher, find Ahmad in Tremé’s second line and uncover what is happening to the city. Survive the opening story, then meet Ronniebaby and enter the original 210-mission campaign. The story unfolds across the Prologue and Chapters One, Two, and Three.',
  },
  {
    h: 'How to play',
    p: 'Move with W, A, S, and D, aim with the mouse, and click or press FIRE to shoot. Press E to use objects and talk to characters, G to enter or exit a vehicle, C to switch between first-person and third-person camera, and Shift to sprint. Hold Q for the weapon wheel, use keys 1 to 4 for your primary weapon slots, R to reload, Tab for the map, and P or Escape to pause. A controller is supported, with the left stick to move, the right stick to aim, and RT to fire, and touch controls offer a joystick, a look area, and labelled action buttons.',
  },
  {
    h: 'Multiplayer and saves',
    p: 'You can play with others by sharing a room code: host a room or join one from the PLAY tab. Your progress can be saved with a save code, loaded with a load code, recovered from a local backup, or stored with cloud saves. Accounts, friends, rankings, and crew finding are available from the PLAY tab.',
  },
  {
    h: 'The world',
    p: 'The city is open to explore, with jobs to take, the BoomCity casino, steamboat shrimping, and the Level 29 estate, including its mansion and penthouse. You can drive 15 vehicle types, search for hidden supply cases, fish for catfish and crawfish near the pier, and visit career interiors such as the garage, armory, detailing bay, business, safehouses, bank, and grocer.',
  },
  {
    h: 'About Level 29',
    p: 'Level 29 Entertainment is a Houston-based creative production company, and Level 29 Games is its games division. We design and publish original games that you can play free in your browser, including Blood in the Bayou, Godlight, Jester Rush, La Familia: Level 29, Dojo of the Three Hands, Crescent City Kingpin, and Level 29 Boot Camp. Find them all at level29ent.com/beta/.',
  },
  {
    h: 'Contact',
    p: 'For questions about Blood in the Bayou, email info@level29ent.com. For more about Level 29 Entertainment, visit level29ent.com.',
  },
  {
    h: 'Privacy',
    p: 'The web version of Blood in the Bayou may show ads served by Google. Read the full Privacy Policy for details about cookies and advertising, and about how the game handles your data.',
  },
]

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#060807] px-4 py-10 text-[#e8e6da] sm:px-8">
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#e7c65a]">Level 29 · Blood in the Bayou</p>
        <h1 className="mt-3 text-3xl font-black sm:text-4xl">About Blood in the Bayou</h1>
        <p className="mt-4 text-sm leading-6 text-white/70">A first-person open-world survival game from Level 29 Entertainment. Play it free in your browser at bloodinthebayougame.com.</p>
        <div className="mt-8 space-y-6">
          {sections.map((section) => (
            <section key={section.h} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
              <h2 className="text-lg font-bold text-[#e7c65a]">{section.h}</h2>
              <p className="mt-2 text-sm leading-6 text-white/75">{section.p}</p>
            </section>
          ))}
        </div>
        <p className="mt-8 text-sm">
          <Link className="underline" href="/">Play the game</Link>
          {' · '}
          <Link className="underline" href="/privacy">Privacy Policy</Link>
          {' · '}
          <Link className="underline" href="https://level29ent.com">Level 29 Entertainment</Link>
        </p>
      </div>
    </main>
  )
}
