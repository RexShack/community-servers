import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { BOOST_WINDOW_DAYS, FREE_BOOSTS_PER_DAY } from "@/lib/boosts/config";
import { CONTACT_EMAIL, OPERATOR_NAME } from "@/lib/legal";
import { SITE_NAME, pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Terms of Service",
  description: `The rules for using ${SITE_NAME}: accounts, free server boosts, acceptable use, server listings and trademarks.`,
  path: "/terms",
});

const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

const sections = [
  {
    id: "about",
    title: "About these terms",
    body: (
      <>
        <p>
          {SITE_NAME} is run by {OPERATOR_NAME}, based in the United Kingdom (&ldquo;we&rdquo;, &ldquo;us&rdquo;). These
          terms apply whenever you use the site or its server pages. By using the site you agree to them.
          If you don&apos;t agree, please don&apos;t use it.
        </p>
        <p>
          How we handle personal data is explained in our <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </>
    ),
  },
  {
    id: "service",
    title: "What the site does",
    body: (
      <>
        <p>
          {SITE_NAME} ranks community game servers for RedM and FiveM. Listings, player counts and server details come
          automatically from the public Cfx.re server list and are refreshed every few minutes.
        </p>
        <p>
          Because the data comes from third parties and from the servers themselves, we can&apos;t guarantee it&apos;s
          complete, accurate or up to date. Servers can be missing, misreport their player counts, or go offline. The
          site is free, and we may change, pause or stop any part of it at any time.
        </p>
      </>
    ),
  },
  {
    id: "accounts",
    title: "Accounts",
    body: (
      <ul>
        <li>You don&apos;t need an account to browse. To boost or review servers you need one, through Discord sign-in, and you need to be a member of our Discord server.</li>
        <li>You must be at least 13 years old to create an account.</li>
        <li>
          One account per person. Don&apos;t create or use extra accounts, or let others use yours, to get more boosts.
        </li>
        <li>
          You&apos;re responsible for activity on your account. Your use of Discord is also governed by Discord&apos;s
          own terms.
        </li>
      </ul>
    ),
  },
  {
    id: "boosts",
    title: "Boosts",
    body: (
      <ul>
        <li>
          Each member gets {FREE_BOOSTS_PER_DAY} free boosts a day, resetting at midnight UTC. You can put them all on
          one server or split them up. Unused boosts don&apos;t roll over.
        </li>
        <li>
          Boosts from the last {BOOST_WINDOW_DAYS} days decide the &ldquo;Most boosted&rdquo; ranking. They show
          support for a server; they aren&apos;t an endorsement by us.
        </li>
        <li>
          Boosts have no monetary value. They can&apos;t be bought, sold, traded, transferred or exchanged for anything,
          and you must not offer or accept payment or in-game rewards for boosts.
        </li>
        <li>
          To keep things fair, we limit boosts per network and don&apos;t allow boosts from brand-new Discord accounts.
          We may change these rules, and remove boosts or whole accounts, where we reasonably believe boosts were
          gained by breaking these terms.
        </li>
      </ul>
    ),
  },
  {
    id: "reviews",
    title: "Reviews",
    body: (
      <ul>
        <li>You can leave one review per server, and edit or delete it. Reviews are public and show your Discord name.</li>
        <li>
          Write honestly about your own experience. Don&apos;t review a server you own or help run, and don&apos;t offer
          or accept anything in return for a review.
        </li>
        <li>
          No abuse, hate, harassment, personal information, advertising or unlawful content. We may hide or delete any
          review, and stop an account from posting.
        </li>
        <li>
          Reviews are members&apos; own opinions, not ours. You keep ownership of what you write and allow us to show it
          on the site. To report a review, email {mail}.
        </li>
      </ul>
    ),
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    body: (
      <>
        <p>When using the site, you must not:</p>
        <ul>
          <li>
            manipulate rankings or boosts, for example with alternative accounts, bots, scripts, VPNs or proxies used to
            get around limits, or coordinated schemes paying for boosts;
          </li>
          <li>attack, overload, probe or disrupt the site, or try to get around its security or rate limits;</li>
          <li>
            scrape the site so heavily that it affects the service for others;
          </li>
          <li>impersonate anyone, or use the site for anything unlawful.</li>
        </ul>
        <p>We may block access, rate-limit requests or suspend accounts that break these rules.</p>
      </>
    ),
  },
  {
    id: "listings",
    title: "Server listings and third-party content",
    body: (
      <>
        <p>
          We don&apos;t run, own, moderate or endorse any listed server. Server names, descriptions, images, tags,
          player lists and links are published by the servers themselves through public lists, and they belong to their
          owners. We aren&apos;t responsible for what happens on a server, its content, rules, mods, community conduct
          or any purchases, donations or subscriptions you make there. Check a server&apos;s own rules and terms before
          joining or paying.
        </p>
        <p>
          Links to other sites, including Discord invites and server websites, are provided for convenience. We
          don&apos;t control those sites.
        </p>
        <p>
          If you own a server and want a listing corrected or removed, or you want to report content that&apos;s
          unlawful or harmful, email {mail} with a link to the page. Removing a server here doesn&apos;t remove it from
          the original public list.
        </p>
      </>
    ),
  },
  {
    id: "trademarks",
    title: "Trademarks and affiliation",
    body: (
      <>
        <p>
          {SITE_NAME} is an independent fan project. It is not affiliated with, endorsed by or sponsored by Cfx.re,
          Rockstar Games, Take-Two Interactive or Discord.
        </p>
        <p>
          RedM, FiveM, Red Dead Redemption, Grand Theft Auto and Discord, and their logos,
          are trademarks of their respective owners. We use the names only to describe which games and platforms the
          listed servers belong to.
        </p>
      </>
    ),
  },
  {
    id: "our-content",
    title: "Our content",
    body: (
      <p>
        The site&apos;s design, code, logo and the rankings and statistics we compile belong to us. You&apos;re welcome
        to link to any page and to share or quote rankings with a credit to {SITE_NAME}. Please don&apos;t copy the
        site as a whole or present our data as your own.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Disclaimers and liability",
    body: (
      <>
        <p>
          The site is provided free, &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. As far as the law allows, we
          make no promises that it will be uninterrupted, error-free or accurate, and we aren&apos;t liable for any loss
          arising from your use of the site, from relying on its data, or from any server you find through it.
        </p>
        <p>
          Nothing in these terms limits or excludes our liability for death or personal injury caused by our negligence,
          for fraud, or for anything else that can&apos;t be limited or excluded under the law of England and Wales. If
          you&apos;re a consumer, your statutory rights aren&apos;t affected.
        </p>
      </>
    ),
  },
  {
    id: "ending",
    title: "Suspension and ending",
    body: (
      <p>
        You can stop using the site at any time and ask us to delete your account, as described in our{" "}
        <Link href="/privacy#delete">Privacy Policy</Link>. We may suspend or close an account, or remove its boosts, if
        it breaks these terms, or if we stop offering accounts or boosts.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to these terms",
    body: (
      <p>
        We may update these terms as the site changes. We&apos;ll change the date at the top of this page, and make
        significant changes clear on the site. Continuing to use the site after a change means you accept the new
        terms.
      </p>
    ),
  },
  {
    id: "law",
    title: "Governing law",
    body: (
      <p>
        These terms are governed by the law of England and Wales, and disputes will be handled by its courts. If you
        live in Scotland or Northern Ireland, you can also bring proceedings in your local courts.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: <p>Questions about these terms, listing requests or reports: {mail}.</p>,
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro={
        <p>
          These are the rules for using {SITE_NAME}. The short version: rankings come from public server lists and
          may not always be right, boosts are free and one account per person, don&apos;t game the rankings, and we
          aren&apos;t responsible for what happens on the servers we list.
        </p>
      }
      sections={sections}
      other={{ href: "/privacy", label: "Privacy Policy" }}
    />
  );
}
