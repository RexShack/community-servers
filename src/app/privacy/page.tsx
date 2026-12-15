import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { BOOST_WINDOW_DAYS, IP_BOOSTS_PER_DAY, MIN_DISCORD_ACCOUNT_AGE_DAYS } from "@/lib/boosts/config";
import { CONTACT_EMAIL, OPERATOR_NAME } from "@/lib/legal";
import { SITE_NAME, pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description: `What ${SITE_NAME} collects when you browse or sign in with Discord, why, how long it's kept, and your rights under UK GDPR.`,
  path: "/privacy",
});

const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

const sections = [
  {
    id: "who-we-are",
    title: "Who we are",
    body: (
      <>
        <p>
          {SITE_NAME} is run by {OPERATOR_NAME}, based in the United Kingdom. For the personal data described here,
          we are the &ldquo;controller&rdquo; under the UK General Data Protection Regulation (UK GDPR) and the Data
          Protection Act 2018.
        </p>
        <p>You can contact us about anything in this policy at {mail}.</p>
      </>
    ),
  },
  {
    id: "browsing",
    title: "When you browse the site",
    body: (
      <>
        <p>You can use the rankings and server pages without an account. When you do:</p>
        <ul>
          <li>
            <strong>Hosting logs.</strong> Our host, Vercel, processes technical request data such as your IP address,
            browser, the page requested and the time, to deliver the site and protect it from abuse. These logs are kept
            for a short period and are not used to identify you.
          </li>
          <li>
            <strong>Analytics.</strong> We use Vercel Web Analytics to count page views and Vercel Speed Insights to
            measure how fast pages load. Both are cookieless: they don&apos;t set cookies or similar identifiers on your
            device, and they don&apos;t build a profile of you across sites. Visits are counted using a short-lived
            value derived from the request that resets daily, and no raw IP address is stored in the analytics.
          </li>
        </ul>
        <p>We don&apos;t use advertising, tracking pixels or third-party marketing tools.</p>
      </>
    ),
  },
  {
    id: "discord",
    title: "When you sign in with Discord",
    body: (
      <>
        <p>
          Signing in is optional and only needed to boost or review servers. We use Discord&apos;s sign-in (OAuth), handled by our
          authentication provider, Supabase. We ask Discord only for the <code>identify</code> and <code>email</code>{" "}
          permissions, so we receive:
        </p>
        <ul>
          <li>your Discord user ID, username and display name;</li>
          <li>your Discord avatar image link;</li>
          <li>the email address on your Discord account.</li>
        </ul>
        <p>
          We also work out when your Discord account was created from its user ID. We never see your Discord password,
          your messages, your friends or the list of Discord servers you&apos;re in.
        </p>
        <p>
          Boosting and reviewing require membership of our Discord server. When you view a server page while signed in, boost or review, our
          Discord bot asks Discord whether your user ID is a member of our server. We don&apos;t store the answer.
        </p>
        <p>
          We use your name and avatar to show that you&apos;re signed in. Your email address is stored by Supabase as
          part of your account; we don&apos;t display it, sell it or send you marketing. We&apos;d only use it to contact
          you about your account if we needed to.
        </p>
        <p>
          Sign-in uses cookies set by Supabase to keep you logged in. These are strictly necessary for the feature you
          asked for, so they don&apos;t need consent. They&apos;re removed when you sign out.
        </p>
      </>
    ),
  },
  {
    id: "boosts",
    title: "Boosts and abuse prevention",
    body: (
      <>
        <p>When you boost a server we record:</p>
        <ul>
          <li>your account ID, the server you boosted and when;</li>
          <li>
            a <strong>salted, one-way hash</strong> of your IP address. We use it to limit boosts from one network to{" "}
            {IP_BOOSTS_PER_DAY} a day across all accounts. We never store the IP address itself.
          </li>
        </ul>
        <p>
          To stop newly made accounts being used to game the rankings, Discord accounts younger than{" "}
          {MIN_DISCORD_ACCOUNT_AGE_DAYS} days can&apos;t boost. This check uses only the account creation date
          described above and doesn&apos;t produce any decision with legal or similarly significant effects.
        </p>
        <p>
          The site shows boost totals for each server (counted over the last {BOOST_WINDOW_DAYS} days). We don&apos;t
          publicly show who boosted which server on the site. When you boost, an alert naming the server is posted in our
          Discord, and in some channels it also shows your Discord name.
        </p>
        <p>
          Owners can claim their server&apos;s page by proving they run it. An owner who has set up a vote webhook or a
          vote API key receives your Discord name and Discord user ID when you boost <em>their</em> server, and can ask us
          whether a given Discord ID has boosted it. They only get this for their own server, and it is how they can
          reward voters in game. If you don&apos;t want that, don&apos;t boost servers that show a &ldquo;Verified owner&rdquo;
          badge. Owners are responsible for how they use it.
        </p>
        <p>
          Site admins can see boost records with the Discord name and ID of the member, so they can deal with abuse. If
          we ban an account from boosting, we keep its Discord ID and the reason until the ban is lifted, even if the
          account is deleted.
        </p>
      </>
    ),
  },
  {
    id: "reviews",
    title: "Reviews",
    body: (
      <>
        <p>
          When you review a server we record your account ID, the server, your star rating, what you wrote and when.
          Reviews are public: anyone can see them with your Discord display name and avatar, and search engines may
          index them, so don&apos;t include personal information.
        </p>
        <p>
          You can edit or delete your review on the server&apos;s page. Site admins can hide or delete reviews, and see
          the Discord ID of the member who wrote them. A review an admin has hidden stays on record until your account
          is deleted.
        </p>
      </>
    ),
  },
  {
    id: "server-data",
    title: "Server and player information",
    body: (
      <>
        <p>
          Server listings come from the public Cfx.re server list (RedM and FiveM). We store aggregate statistics about servers, such as player
          counts and rank over time. These statistics don&apos;t contain information about individual players.
        </p>
        <p>
          Some server pages show the list of players currently on a server, exactly as that server publishes it
          publicly. We fetch it live to display it and don&apos;t store it. If you want your in-game name hidden, the
          server&apos;s owner controls what their server publishes; you can also contact us.
        </p>
      </>
    ),
  },
  {
    id: "lawful-bases",
    title: "Why we use your data (lawful bases)",
    body: (
      <ul>
        <li>
          <strong>To provide your account, boosts and reviews</strong>: to perform our agreement with you when you sign up
          (our <Link href="/terms">Terms of Service</Link>).
        </li>
        <li>
          <strong>To prevent abuse and keep the rankings fair</strong> (network limits, account age and Discord membership checks, hosting
          logs): our legitimate interest in running a fair and secure service.
        </li>
        <li>
          <strong>To understand how the site is used and keep it fast</strong> (cookieless analytics): our legitimate
          interest in improving the site, using the least intrusive tools available.
        </li>
        <li>
          <strong>To meet legal obligations</strong>, where the law requires us to keep or disclose information.
        </li>
      </ul>
    ),
  },
  {
    id: "sharing",
    title: "Who we share data with",
    body: (
      <>
        <p>We don&apos;t sell personal data. We use these service providers, who process data on our behalf:</p>
        <ul>
          <li>
            <strong>Vercel Inc.</strong> for hosting, analytics and speed measurement;
          </li>
          <li>
            <strong>Supabase Inc.</strong> for sign-in and our database, which is hosted in London (UK);
          </li>
          <li>
            <strong>Discord Inc.</strong>, which handles the sign-in step itself under its own privacy policy, and receives your user ID when we check
            that you&apos;re in our server.
          </li>
        </ul>
        <p>
          Vercel and Supabase are US companies, so some data may be processed in the United States. Where that happens,
          it&apos;s covered by safeguards recognised under UK law, such as the UK Extension to the EU-US Data Privacy
          Framework or the UK International Data Transfer Addendum to the EU Standard Contractual Clauses.
        </p>
        <p>We may also disclose information if the law requires it, or to protect the site and its users from abuse.</p>
      </>
    ),
  },
  {
    id: "retention",
    title: "How long we keep data",
    body: (
      <ul>
        <li>
          <strong>Your account</strong> (Discord ID, name, avatar link, email): until you ask us to delete it.
        </li>
        <li>
          <strong>Boost records</strong>, including the hashed network value: while your account exists. Only boosts
          from the last {BOOST_WINDOW_DAYS} days count towards rankings. They&apos;re deleted with your account.
        </li>
        <li>
          <strong>Reviews</strong>: until you or an admin delete them, or your account is deleted.
        </li>
        <li>
          <strong>Hosting logs and analytics</strong>: for the limited periods set by Vercel.
        </li>
        <li>
          <strong>Server statistics</strong>: kept to show history and trends. They aren&apos;t personal data.
        </li>
      </ul>
    ),
  },
  {
    id: "delete",
    title: "Deleting your account",
    body: (
      <>
        <p>
          Email {mail} from the email address on your Discord account, or include your Discord username, and ask us to
          delete your account. We&apos;ll delete your account and all of your boost records and reviews, normally within 30 days,
          and confirm when it&apos;s done. Server boost totals will drop accordingly.
        </p>
        <p>
          You can also remove {SITE_NAME}&apos;s access from Discord at any time under User Settings, Authorized Apps.
          That stops future sign-ins but doesn&apos;t delete the data we already hold, so email us as well.
        </p>
      </>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <>
        <p>Under UK data protection law you have the right to:</p>
        <ul>
          <li>access the personal data we hold about you and get a copy of it;</li>
          <li>have inaccurate data corrected;</li>
          <li>have your data deleted;</li>
          <li>restrict or object to how we use it, including where we rely on legitimate interests;</li>
          <li>receive your data in a portable format.</li>
        </ul>
        <p>
          To use any of these rights, email {mail}. We&apos;ll respond within one month. We may need to confirm the
          request comes from the account holder.
        </p>
        <p>
          If you&apos;re unhappy with how we&apos;ve handled your data, please tell us first so we can try to put it
          right. You also have the right to complain to the Information Commissioner&apos;s Office (ICO) at{" "}
          <a href="https://ico.org.uk/make-a-complaint/" target="_blank" rel="noopener noreferrer">
            ico.org.uk
          </a>{" "}
          or on 0303 123 1113.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        Accounts are for people aged 13 or over, matching Discord&apos;s own minimum age in the UK. If you believe a
        child under 13 has signed in, contact us and we&apos;ll delete the account.
      </p>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        Data is sent over HTTPS. Our boost tables can only be reached by the site&apos;s server code, not from
        browsers, and IP addresses are hashed before they&apos;re stored. No system is perfectly secure, but if a breach
        affects your data we&apos;ll tell you and the ICO where the law requires it.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We&apos;ll update this page when what we collect or how we use it changes, and change the date at the top. If a
        change is significant we&apos;ll make it clear on the site.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={
        <p>
          This policy explains what personal data {SITE_NAME} collects, why, how long we keep it and the choices you
          have. In short: browsing needs no account and uses no cookies for tracking. If you sign in with Discord to
          boost or review servers, we keep your Discord name, avatar, ID and email, and your boosts and reviews.
        </p>
      }
      sections={sections}
      other={{ href: "/terms", label: "Terms of Service" }}
    />
  );
}
