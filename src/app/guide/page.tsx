import type { Metadata } from "next";
import Link from "next/link";
import {
  BOOST_WINDOW_DAYS,
  FREE_BOOSTS_PER_DAY,
  IP_BOOSTS_PER_DAY,
  MIN_DISCORD_ACCOUNT_AGE_DAYS,
} from "@/lib/boosts/config";
import { REPORT_MAX_LENGTH, REPORT_MIN_LENGTH, REPORTS_PER_DAY } from "@/lib/reports/config";
import { REVIEW_MAX_LENGTH, REVIEW_MIN_LENGTH, REVIEWS_PER_DAY } from "@/lib/reviews/config";
import { TOP_N } from "@/lib/servers";
import { DISCORD_URL, SITE_NAME, pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "User guide",
  description: `How to use ${SITE_NAME}: finding RedM and FiveM servers, reading the rankings and history, boosting, reviews and getting your server listed.`,
  path: "/guide",
});

const discord = (
  <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer">
    our Discord server
  </a>
);

const sections = [
  {
    id: "start",
    title: "Getting started",
    body: (
      <>
        <p>
          {SITE_NAME} ranks community servers for <Link href="/redm">RedM</Link> and <Link href="/fivem">FiveM</Link> by
          how many people are playing on them. You can browse everything without an account.
        </p>
        <ul>
          <li>
            The <Link href="/">home page</Link> shows live player totals, the servers trending now, the latest member
            reviews and the top 10 for each game.
          </li>
          <li>Each game page has the full ranking of up to {TOP_N} servers, also split into numbered pages at the bottom.</li>
          <li>Click a server to see its own page.</li>
        </ul>
        <p>Some sections only appear once there is something to show, such as trends or reviews.</p>
      </>
    ),
  },
  {
    id: "finding",
    title: "Finding a server",
    body: (
      <>
        <p>On a game page you can narrow and reorder the list:</p>
        <ul>
          <li>
            <strong>Search</strong> by name, description, tag, map or game mode.
          </li>
          <li>
            <strong>Language</strong>, <strong>framework</strong> (RSG, VORP, QBCore, ESX and more),{" "}
            <strong>play style</strong>, <strong>whitelist</strong> and <strong>popular tags</strong> filter the list. The
            framework, style and whitelist filters come from what servers publish, or from the owner if they have
            claimed the page, so a few servers may be missing. <strong>New this week</strong> shows servers that only
            just reached the ranking. Use &ldquo;Clear filters&rdquo; to start again.
          </li>
          <li>
            Each game also has ready-made lists, such as English servers or RSG servers, linked under its ranking. The{" "}
            <Link href="/rising">Rising</Link> page shows the fastest growing and newest servers.
          </li>
          <li>
            <strong>Most players</strong> is the normal ranking.
          </li>
          <li>
            <strong>Trending</strong> shows servers that are growing, comparing the last 24 hours with the 24 hours
            before.
          </li>
          <li>
            <strong>Fullest</strong> puts the servers using most of their slots first.
          </li>
          <li>
            <strong>Most boosted</strong> orders servers by member boosts.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "rows",
    title: "What the rankings show",
    body: (
      <ul>
        <li>
          <strong>Rank</strong>: position by players online. Boosts settle ties. An arrow or &ldquo;New&rdquo; shows
          the change since yesterday.
        </li>
        <li>
          <strong>Players</strong>: how many are online, and how full the server is.
        </li>
        <li>
          <strong>Badges</strong>: boosts, average review rating, growth for trending servers, and
          &ldquo;Featured&rdquo; for servers picked by our admins.
        </li>
        <li>
          <strong>Discord icon</strong>: a link to the server&apos;s own Discord, if it publishes one.
        </li>
      </ul>
    ),
  },
  {
    id: "server-page",
    title: "Server pages",
    body: (
      <>
        <p>A server&apos;s page brings together:</p>
        <ul>
          <li>how to join, using the connect button or address, and its Discord link;</li>
          <li>players online, capacity, rank, details, tags and the resources it runs;</li>
          <li>the names of players online, if the server publishes them;</li>
          <li>boosts and member reviews.</li>
        </ul>
        <h3>History</h3>
        <p>
          We record player counts every 15 minutes for servers that reach the top {TOP_N}. The page charts the last 24
          hours, 7 days and 30 days, and shows peak and average players, uptime, rank trend and the busiest hours of the
          day. A newly tracked server needs a little time before these appear.
        </p>
      </>
    ),
  },
  {
    id: "account",
    title: "Signing in",
    body: (
      <>
        <p>
          Sign in with Discord using the button at the top of the page. You only need this to boost or review. To do
          either you also need to:
        </p>
        <ul>
          <li>be a member of {discord};</li>
          <li>have a Discord account at least {MIN_DISCORD_ACCOUNT_AGE_DAYS} days old.</li>
        </ul>
        <p>To sign out, open the menu under your name.</p>
      </>
    ),
  },
  {
    id: "boosts",
    title: "Boosting a server",
    body: (
      <>
        <p>Boosts are a free way to support the servers you like. Open a server page and press Boost this server.</p>
        <ul>
          <li>
            You get {FREE_BOOSTS_PER_DAY} a day, resetting at midnight UTC. Give them all to one server or share them
            out. Unused boosts don&apos;t carry over.
          </li>
          <li>Totals count the last {BOOST_WINDOW_DAYS} days.</li>
          <li>One network can give no more than {IP_BOOSTS_PER_DAY} boosts a day across all accounts.</li>
          <li>A server has to be online to be boosted.</li>
        </ul>
      </>
    ),
  },
  {
    id: "reviews",
    title: "Reviewing a server",
    body: (
      <>
        <p>
          On a server page, pick 1 to 5 stars, write between {REVIEW_MIN_LENGTH} and {REVIEW_MAX_LENGTH} characters and
          press Post review.
        </p>
        <ul>
          <li>You can leave one review per server, and edit or delete it from the same page.</li>
          <li>You can post up to {REVIEWS_PER_DAY} new reviews a day.</li>
          <li>Reviews are public and show your Discord name and avatar.</li>
          <li>
            Write about your own experience. Don&apos;t review a server you own or help run. Moderators can hide reviews
            that break the <Link href="/terms#reviews">rules</Link>.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "reports",
    title: "Reporting a server",
    body: (
      <>
        <p>
          If a server breaks the rules, for example fake player numbers, scams or offensive content, use Report this
          server at the bottom of its page. You must give a reason of {REPORT_MIN_LENGTH} to {REPORT_MAX_LENGTH}{" "}
          characters.
        </p>
        <ul>
          <li>Reports go to the site admins only. They are not shown publicly.</li>
          <li>You can have one open report per server, and send up to {REPORTS_PER_DAY} reports a day.</li>
          <li>The same rules as reviewing apply: Discord sign-in, an account old enough and membership of our Discord.</li>
        </ul>
      </>
    ),
  },
  {
    id: "owners",
    title: "For server owners",
    body: (
      <>
        <p>
          There&apos;s nothing to submit. Listings come automatically from the public Cfx.re server list, and the top{" "}
          {TOP_N} servers for each game by players online are ranked.
        </p>
        <ul>
          <li>
            Your name, description, images, tags and links are what your server publishes. Change them in your server
            settings and we&apos;ll pick the changes up.
          </li>
          <li>Include your Discord invite in your server&apos;s published details to get the Discord link.</li>
          <li>
            Share your server page with your community so they can boost and review it. Don&apos;t offer rewards for
            reviews.
          </li>
        </ul>
        <h3>Claim your page</h3>
        <p>
          Open your server&apos;s page and choose &ldquo;Own this server? Claim it&rdquo;. You prove you run the server by
          adding one line to its <code>server.cfg</code> (<code>sets ggshard_verify &quot;your-code&quot;</code>), which
          appears in the public server list. Once verified you get a &ldquo;Verified owner&rdquo; badge and can set your
          own description, Discord invite, website, banner, framework, play style, whitelist and voice details.
        </p>
        <h3>Badges and widgets</h3>
        <p>
          Every server page has copy-paste code for a live badge (Markdown, HTML or BBCode) and an iframe widget with a
          Join button. They update every few minutes, so they are safe to put in a README, a Tebex store or your
          website.
        </p>
        <h3>Vote webhook and API</h3>
        <p>
          Members can boost your server every day. From the manage page you can have each boost sent to you, to
          reward voters in game. Boosting is free for members, so rewards are fine here, but never charge for them.
        </p>
        <ul>
          <li>
            <strong>Discord:</strong> paste a Discord channel webhook URL and each vote appears as a message.
          </li>
          <li>
            <strong>Your own code:</strong> use any public <code>https://</code> URL. We send a JSON{" "}
            <code>POST</code> with <code>event</code> (<code>vote</code> or <code>test</code>), <code>game</code>,{" "}
            <code>server</code> (<code>id</code>, <code>name</code>, <code>url</code>), <code>voter</code> (
            <code>discord_id</code>, <code>name</code>) and <code>timestamp</code>. The{" "}
            <code>X-GGShard-Signature</code> header is <code>sha256=</code> and the HMAC-SHA256 (hex) of{" "}
            <code>{"<X-GGShard-Timestamp>.<body>"}</code> using the signing secret from the manage page. Check it, and
            reject old timestamps.
          </li>
          <li>
            <strong>Check a player:</strong> <code>GET /api/v1/votes/&lt;discord id&gt;</code> with{" "}
            <code>Authorization: Bearer &lt;your API key&gt;</code> returns <code>voted</code> (in the last 24 hours),{" "}
            <code>votes_24h</code>, <code>votes_{BOOST_WINDOW_DAYS}d</code> and <code>last_vote_at</code>.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "help",
    title: "Questions and problems",
    body: (
      <>
        <p>
          <strong>Why is a server missing?</strong> It may be offline, outside the top {TOP_N}, or hidden by a
          moderator.
        </p>
        <p>
          <strong>Why can&apos;t I boost or review?</strong> Check that you&apos;ve joined {discord} and that your
          account is old enough. The page tells you what stopped it.
        </p>
        <p>
          <strong>Need more help, or want to report something?</strong> Ask in {discord}, or see the contact details in
          our <Link href="/terms#contact">Terms of Service</Link>.
        </p>
      </>
    ),
  },
];

export default function GuidePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold">User guide</h1>
      <p className="mt-2 text-muted">How {SITE_NAME} works and what you can do here.</p>
      <nav aria-label="Contents" className="mt-8 rounded-xl border border-border bg-surface p-5">
        <p className="text-sm font-medium">Contents</p>
        <ol className="mt-3 grid gap-1.5 text-sm text-muted sm:grid-cols-2">
          {sections.map((s, i) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="hover:text-foreground">
                {i + 1}. {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div className="legal mt-10">
        {sections.map((s, i) => (
          <section key={s.id} id={s.id} className="scroll-mt-32 lg:scroll-mt-20">
            <h2>
              {i + 1}. {s.title}
            </h2>
            {s.body}
          </section>
        ))}
      </div>
    </div>
  );
}
