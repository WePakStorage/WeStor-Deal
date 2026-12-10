import { ArrowRight, Check, Dumbbell, Moon, Sparkles } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { FeatureCarousel, PillarPreviews, ProgressPreview, TodayPreview } from "@/components/landing/previews";
import { config } from "@/lib/config";
import { FREE_FEATURES, PRICING, PRO_FEATURES } from "@/lib/plans";

const FAQ = [
  { q: "Is Dreamr free?", a: "Yes. Workouts, manual sleep tracking, up to 8 habits, the daily dashboard, Dream Score and 7 to 90-day reports are free. Pro adds longer analytics, unlimited routines and habits, longer challenges and the AI coach where available." },
  { q: "Does Dreamr connect to my watch or phone health data?", a: "Not yet. Wearable and health-platform integrations are planned. Until they launch, you log your own workouts and sleep, and Dreamr never invents data it doesn't have." },
  { q: "How is the Dream Score calculated?", a: "35% training, 35% sleep and 30% habits, based only on what you planned and logged. Rest days count as rest, not failure. Tap the score in the app to see the full breakdown." },
  { q: "Who can see my data?", a: "Only you. Nothing is shared unless you create a share card and choose what goes on it. Journal entries are never included in shares or sent to the AI coach." },
  { q: "Is Dreamr medical advice?", a: "No. Dreamr is a tracking and motivation tool. Talk to a qualified professional about medical, sleep or training concerns." },
  { q: "Can I export or delete my data?", a: "Yes. Export everything as JSON or CSV from Settings at any time, and delete your account permanently from the same place." },
];

export default function Landing() {
  const start = config.cloud ? "/signup" : "/onboarding";
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line-soft bg-bg/80 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3" aria-label="Main">
          <Link href="/" aria-label="Dreamr home">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <a href="#how" className="btn btn-quiet btn-sm hidden sm:inline-flex">How it works</a>
            <a href="#membership" className="btn btn-quiet btn-sm hidden sm:inline-flex">Membership</a>
            {config.cloud && (
              <Link href="/login" className="btn btn-quiet btn-sm">
                Sign in
              </Link>
            )}
            <Link href={start} className="btn btn-primary btn-sm">
              Start
            </Link>
          </div>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-14 md:grid-cols-[1.1fr_1fr] md:pt-24">
          <div className="rise">
            <p className="eyebrow text-lime">Dream big. Show up daily.</p>
            <h1 className="display mt-4 text-5xl font-semibold leading-[1.05] sm:text-6xl">Become who you dream of being.</h1>
            <p className="mt-5 max-w-lg text-lg text-muted">Track your workouts, improve your sleep and build better habits. Everything you need to show up for yourself, all in one place.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={start} className="btn btn-primary">
                Start Your Journey <ArrowRight className="size-4" aria-hidden />
              </Link>
              <a href="#features" className="btn btn-ghost">
                Explore Dreamr
              </a>
            </div>
            {!config.cloud && <p className="mt-4 text-xs text-muted">Accounts aren&apos;t enabled on this site yet, so Dreamr runs in local mode: your data stays in this browser.</p>}
          </div>
          <TodayPreview />
        </section>

        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16">
          <h2 className="display text-3xl font-semibold sm:text-4xl">Three pillars. One daily rhythm.</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              { icon: Dumbbell, name: "Train", tone: "text-purple", body: "Log strength, cardio and everything between. Personal records find themselves." },
              { icon: Moon, name: "Recover", tone: "text-blue", body: "Track your sleep, build a bedtime routine and see how consistent you really are." },
              { icon: Sparkles, name: "Grow", tone: "text-lime", body: "Build habits on a schedule that fits your life, with streaks that respect rest days." },
            ].map((p) => (
              <div key={p.name} className="card p-6">
                <p.icon className={`size-6 ${p.tone}`} aria-hidden />
                <h3 className="display mt-4 text-xl font-semibold">{p.name}</h3>
                <p className="mt-2 text-muted">{p.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-10">
            <FeatureCarousel />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="display text-3xl font-semibold sm:text-4xl">Built for the moment you&apos;re in.</h2>
          <p className="mt-3 max-w-xl text-muted">Mid-set, half-awake or winding down: every screen is designed to be quick enough to actually use.</p>
          <div className="mt-8">
            <PillarPreviews />
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-2">
          <div>
            <h2 className="display text-3xl font-semibold sm:text-4xl">See your progress, honestly.</h2>
            <p className="mt-3 text-muted">Charts, streaks, personal records and a weekly review, from 7 days to all time. Built from what you logged, and nothing else.</p>
          </div>
          <ProgressPreview />
        </section>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16">
          <h2 className="display text-3xl font-semibold sm:text-4xl">How it works</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              { t: "Set your direction", b: "Tell Dreamr what you're working toward, your training days and your sleep goal. It takes about two minutes." },
              { t: "Show up daily", b: "Log a workout, your sleep and your habits. A quick check-in keeps you honest with yourself." },
              { t: "Watch it compound", b: "Your Dream Score, streaks and weekly review show the momentum you're building." },
            ].map((s, i) => (
              <li key={s.t} className="card p-6">
                <span className="display num text-3xl font-semibold text-purple">{i + 1}</span>
                <h3 className="mt-3 text-lg font-semibold">{s.t}</h3>
                <p className="mt-2 text-muted">{s.b}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="membership" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16">
          <h2 className="display text-3xl font-semibold sm:text-4xl">Membership</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="card p-6">
              <h3 className="text-lg font-semibold">Free</h3>
              <p className="display num mt-2 text-4xl font-semibold">$0</p>
              <ul className="mt-5 space-y-2 text-sm">
                {FREE_FEATURES.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-lime" aria-hidden /> {f}
                  </li>
                ))}
              </ul>
            </div>
            <div className="card border-purple/50 p-6">
              <h3 className="text-lg font-semibold">Pro</h3>
              <p className="display num mt-2 text-4xl font-semibold">
                ${PRICING.monthly}
                <span className="text-base font-normal text-muted">/month</span>
              </p>
              <p className="text-sm text-muted">or ${PRICING.yearly}/year</p>
              <ul className="mt-5 space-y-2 text-sm">
                {PRO_FEATURES.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-purple" aria-hidden /> {f}
                  </li>
                ))}
              </ul>
              {!config.billing && <p className="mt-5 rounded-xl bg-purple-soft px-3 py-2 text-sm">Pro is coming soon. Everything free stays free.</p>}
            </div>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-5 py-16">
          <h2 className="display text-3xl font-semibold sm:text-4xl">Questions</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map((f) => (
              <details key={f.q} className="card group p-5">
                <summary className="cursor-pointer list-none font-semibold marker:hidden">{f.q}</summary>
                <p className="mt-3 text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="px-5 py-24 text-center">
          <h2 className="display mx-auto max-w-2xl text-4xl font-semibold sm:text-5xl">Your future is built by what you do today.</h2>
          <Link href={start} className="btn btn-lime mt-8">
            Start Your Journey <ArrowRight className="size-4" aria-hidden />
          </Link>
        </section>
      </main>

      <footer className="border-t border-line-soft px-5 py-8 text-sm text-muted">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <Logo />
          <div className="flex gap-4">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <a href="#faq">FAQ</a>
          </div>
          <p>Dreamr is not a medical device and doesn&apos;t give medical advice.</p>
        </div>
      </footer>
    </div>
  );
}
