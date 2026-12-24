import { useEffect, type ReactNode } from "react";
import { useTitle } from "../lib/hooks";
import { Link } from "../lib/router";

// Cue is run by one person, not a company.
// TODO before launch: a postal address may be required here for EU consumer and GDPR rules.
const OPERATOR = {
  name: "Domagoj Milardović",
  email: "domemdev+cuesupport@gmail.com",
};
// A plain link: mailto in a new tab leaves an empty tab behind in some browsers.
const Mail = () => (
  <a href={`mailto:${OPERATOR.email}`} className="text-accent underline-offset-4 hover:underline">
    {OPERATOR.email}
  </a>
);
const UPDATED = "2 December 2026";

const SECTIONS = [
  { id: "terms", label: "Terms of Service" },
  { id: "privacy", label: "Privacy Policy" },
  { id: "credits", label: "Credits & attributions" },
];

const H2 = ({ id, children }: { id: string; children: ReactNode }) => (
  <h2 id={id} className="font-display text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
    {children}
  </h2>
);
const H3 = ({ children }: { children: ReactNode }) => <h3 className="mt-9 font-display text-xl font-semibold tracking-[-0.02em] text-ink">{children}</h3>;
const P = ({ children }: { children: ReactNode }) => <p className="mt-3 leading-relaxed text-ink-2">{children}</p>;
const UL = ({ children }: { children: ReactNode }) => <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 leading-relaxed text-ink-2 marker:text-ink-3">{children}</ul>;
const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="text-accent underline-offset-4 hover:underline">
    {children}
  </a>
);

/** Terms of Service, Privacy Policy and third-party credits, on one page with a section index. */
export function Legal() {
  useTitle("Legal · Cue");
  // Router navigation lands at the top; jump to /legal#privacy etc. once the page is rendered.
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);

  return (
    <main id="main" className="mx-auto max-w-[1360px] gutter pb-24 pt-10 sm:pt-14">
      <p className="text-[0.8125rem] font-semibold uppercase tracking-[0.08em] text-accent">Legal</p>
      <h1 className="mt-3 font-display text-[clamp(2.25rem,5vw,3.75rem)] font-semibold leading-[1.02] tracking-[-0.035em]">The fine print, in plain words</h1>
      <p className="mt-4 max-w-2xl text-ink-2">Last updated {UPDATED}. If anything here is unclear, write to <Mail />.</p>

      <div className="mt-12 grid gap-12 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
          <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                {/* Plain hash links: the browser scrolls within the page, no route change. */}
                <a href={`#${s.id}`} className="block rounded-lg px-3 py-2 text-sm font-medium text-ink-2 hover:bg-hover hover:text-ink">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex max-w-3xl flex-col gap-20">
          <section aria-labelledby="terms">
            <H2 id="terms">Terms of Service</H2>
            <P>
              These terms are an agreement between you and {OPERATOR.name}, the solo developer who runs Cue (Cue is not a company). By using Cue you accept them. If you
              don't, please don't use the service.
            </P>

            <H3>1. What Cue is</H3>
            <P>
              Cue helps you look up films and series, see where they stream in your country, track what you've watched, keep lists, and share opinions.
              Cue is free. It does not stream anything itself and is not affiliated with any streaming service.
            </P>
            <P>
              Show details come from TMDB and streaming availability comes from JustWatch via TMDB. That information can be incomplete, out of date or
              wrong, so check with the streaming service before you pay for anything.
            </P>

            <H3>2. Non-profit, and no piracy</H3>
            <P>
              Cue is a non-profit hobby project: it has no ads, sells nothing and doesn&rsquo;t make money from your data. It is not a registered charity
              or non-profit organisation, just one developer covering the running costs. If Cue grows and those costs rise, it may ask for voluntary
              donations. Donating will never be required to use Cue.
            </P>
            <P>
              Cue does not host, stream or link to pirated or unauthorised copies of anything. It only shows where a title is officially available and
              links to those streaming services and JustWatch. Don&rsquo;t post links to pirated content in reviews or anywhere else on Cue; it will be removed.
            </P>

            <H3>3. Your account</H3>
            <UL>
              <li>You need an account to save lists, track progress and write reviews. Browsing works without one.</li>
              <li>You must be at least 16 years old to create an account.</li>
              <li>Use a real email address you control, and keep your password to yourself. You're responsible for what happens under your account.</li>
              <li>You can stop using Cue at any time. To delete your account and everything linked to it, choose Delete account in the account menu, or email <Mail />.</li>
            </UL>

            <H3>4. Reviews and lists you create</H3>
            <P>
              You keep ownership of what you write. By posting a review you allow Cue to store it and show it to other people on Cue, without your name,
              for as long as it stays posted. You can edit or delete your own reviews at any time.
            </P>
            <P>Reviews must not contain:</P>
            <UL>
              <li>hate speech, harassment, threats, or anything that attacks people for who they are;</li>
              <li>anyone's personal information, including your own;</li>
              <li>illegal content, sexual content, or links to either;</li>
              <li>advertising, spam, or content copied from someone else;</li>
              <li>major spoilers without a warning at the start.</li>
            </UL>
            <P>
              We may remove reviews that break these rules, and suspend accounts that keep breaking them. To report a review, email <Mail />{" "}
              with the show and the text of the review.
            </P>
            <P>
              A list you share by link can be seen by anyone who has the link. You can turn sharing off, or reset the link, from the list's Share panel.
            </P>

            <H3>5. Fair use of the service</H3>
            <UL>
              <li>Don't try to break, overload or get around the security of Cue.</li>
              <li>Don't scrape or copy Cue's data in bulk, or use automated tools to post content.</li>
              <li>Don't use Cue to break the law or other people's rights.</li>
            </UL>

            <H3>6. Other people's content and services</H3>
            <P>
              Posters, images and show information belong to their owners and are provided by TMDB. Streaming service names and logos are trademarks of
              their owners. Links to streaming services and JustWatch take you to sites we don't control; their own terms apply there.
            </P>

            <H3>7. No guarantees</H3>
            <P>
              Cue is provided as it is. We work to keep it running and accurate, but we can't promise it will always be available, error-free, or that
              availability information is correct. We may change or stop features at any time.
            </P>
            <P>
              To the extent the law allows, we aren't liable for indirect losses, or for losses caused by information from third parties such as TMDB or
              JustWatch. Nothing in these terms limits liability that can't be limited by law, or your rights as a consumer.
            </P>

            <H3>8. Changes to these terms</H3>
            <P>
              If we change these terms, we'll update the date at the top of this page, and for significant changes we'll tell signed-in users in the app.
              Continuing to use Cue after a change means you accept the new terms.
            </P>

            <H3>9. Law</H3>
            <P>
              These terms are governed by the law of the Republic of Croatia. If you live in the EU, you also keep the protection of the consumer laws of
              your country, and you can bring a claim in your local courts.
            </P>
          </section>

          <section aria-labelledby="privacy">
            <H2 id="privacy">Privacy Policy</H2>
            <P>
              The short version: Cue stores only what it needs to work. No ads, no analytics, no tracking cookies, and we never sell your data. The data
              controller is {OPERATOR.name}, the solo developer who runs Cue, reachable at <Mail />.
            </P>

            <H3>What we store when you have an account</H3>
            <UL>
              <li>
                <strong className="text-ink">Account:</strong> your email address, the name you choose, and your password in hashed form (we can't read it). If you
                sign in with Google, we get your name and email address from Google instead, and no password.
              </li>
              <li>
                <strong className="text-ink">Your activity:</strong> your lists and their sharing settings, the shows on them, your watch progress and
                ratings, and lists you follow.
              </li>
              <li>
                <strong className="text-ink">Shared lists:</strong> when you join a list someone shared, or mark one of its shows watched, anyone with
                its link sees your name and which of its shows you&rsquo;ve watched or are watching. The list&rsquo;s other people also see when you
                last watched those shows and, if the list shows progress, which episode. Leave the list to stop that.
              </li>
              <li>
                <strong className="text-ink">Reviews:</strong> the text and your love/hate verdict. Each review is stored with your account so that you can
                edit or delete it, but your name or account is never shown to anyone else.
              </li>
              <li>
                <strong className="text-ink">Taste buddy:</strong> Wrapped compares what account holders have watched to find each person&rsquo;s closest
                match. You can be someone&rsquo;s match, but they only see a rounded percentage and the genres you share, never your name or titles.
              </li>
            </UL>
            <P>Without an account, we store nothing about you on our servers.</P>

            <H3>What is stored on your device</H3>
            <UL>
              <li>Your sign-in session, in your browser's local storage, so you stay signed in.</li>
              <li>The country you picked for "where to watch", in local storage.</li>
              <li>Copies of Cue's own app files, so the installed app opens quickly and offline.</li>
            </UL>
            <P>These aren't used for tracking. Clearing your browser's site data removes them.</P>

            <H3>Why we use it</H3>
            <P>
              We use your data only to provide the service you asked for: keeping your account, lists and reviews (performing our agreement with you, GDPR
              Art. 6(1)(b)), and keeping Cue secure and free of abuse (our legitimate interest, Art. 6(1)(f)).
            </P>

            <H3>Who else is involved</H3>
            <UL>
              <li>
                <strong className="text-ink">Convex</strong> hosts our database and servers. Your account data is stored there and may be processed in the
                United States, under the EU's Standard Contractual Clauses.
              </li>
              <li>
                <strong className="text-ink">Cloudflare</strong> hosts the website and keeps short-lived technical logs, such as IP addresses, to run and protect
                it.
              </li>
              <li>
                <strong className="text-ink">TMDB</strong>: your browser loads posters and images directly from TMDB's servers, which see your IP address
                like any website does. Our servers fetch show data from TMDB without sending anything about you.
              </li>
              <li>
                <strong className="text-ink">Google</strong>, only if you choose to sign in with it: Google confirms who you are and shares your name and
                email address with us.
              </li>
              <li>
                <strong className="text-ink">JustWatch and streaming services</strong> only receive your visit if you click a link to them.
              </li>
            </UL>

            <H3>How long we keep it</H3>
            <P>
              Until you delete it or ask us to delete your account. Deleting your account removes your lists, progress, follows and reviews. Short-lived
              server logs are deleted automatically by our hosting providers.
            </P>

            <H3>Your rights</H3>
            <P>
              Under the GDPR you can ask to see the data we hold about you, correct it, delete it, receive a copy in a portable format, or object to how we
              use it. For a copy, choose My data (PDF) in the account menu: it opens everything Cue stores about you as a page you can save as a PDF. For anything else, email <Mail /> and we'll answer within one month. If you think we've mishandled your data, you can complain to the Croatian
              data protection authority,{" "}
              <A href="https://azop.hr/">AZOP (Agencija za zaštitu osobnih podataka)</A>, or the authority in your own EU country.
            </P>

            <H3>Children</H3>
            <P>Cue is not meant for children under 16, and we don't knowingly create accounts for them.</P>
          </section>

          <section aria-labelledby="credits">
            <H2 id="credits">Credits & attributions</H2>
            <UL>
              <li>
                Film and series data and images from <A href="https://www.themoviedb.org/">TMDB</A>. This product uses the TMDB API but is not endorsed or
                certified by TMDB.
              </li>
              <li>
                Streaming availability from <A href="https://www.justwatch.com/">JustWatch</A>, provided through TMDB.
              </li>
              <li>
                Icons from the <A href="https://www.figma.com/community/file/1166831539721848736">Solar icon set</A> by 480 Design, licensed under{" "}
                <A href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</A>.
              </li>
              <li>
                Country flags from <A href="https://gitlab.com/catamphetamine/country-flag-icons">country-flag-icons</A> (MIT).
              </li>
              <li>
                Fonts: <A href="https://rsms.me/inter/">Inter</A> and <A href="https://fonts.google.com/specimen/Space+Grotesk">Space Grotesk</A>, under the
                SIL Open Font License.
              </li>
              <li>
                Animation components adapted from <A href="https://magicui.design/">Magic UI</A> (MIT) and built with{" "}
                <A href="https://motion.dev/">Motion</A> (MIT).
              </li>
            </UL>
          </section>

          <p className="text-sm text-ink-3">
            <Link to="/" className="text-accent underline-offset-4 hover:underline">
              Back to Discover
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
