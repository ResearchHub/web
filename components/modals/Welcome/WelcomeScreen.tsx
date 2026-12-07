import { Check, Sparkles, Star } from 'lucide-react';
import { ReactNode } from 'react';
import { cn } from '@/utils/styles';
import { generatePixelScientistAvatarUri } from '@/utils/pixelScientistAvatar';
import {
  STORY_NEIGHBOURS,
  STORY_PROPOSALS,
  STORY_RFP,
  StoryPerson,
  StoryProposal,
} from './welcomeData';
import styles from './welcome.module.css';

/** Reviewer faces shown on a proposal before the count takes over. */
const MAX_FACES = 3;

export const formatDollars = (n: number) => '$' + Math.round(n).toLocaleString('en-US');

const sum = (funders: StoryProposal['funders']) => funders.reduce((n, f) => n + f.usd, 0);

/** A proposal's funding split into what funders gave and what people chipped in. */
export function fundingSplit(p: StoryProposal) {
  const orgs = p.funders.filter((f) => f.kind === 'funder');
  const people = p.funders.filter((f) => f.kind === 'person');
  const orgTotal = sum(orgs);
  const peopleTotal = sum(people);
  return { orgs, people, orgTotal, peopleTotal, total: orgTotal + peopleTotal };
}

const TOTAL_RAISED = STORY_PROPOSALS.reduce((n, p) => n + fundingSplit(p).total, 0);

function Face({ person }: { person: StoryPerson }) {
  return (
    <img
      className={cn(styles.av, !person.image && styles.px)}
      src={person.image ?? generatePixelScientistAvatarUri(person.name)}
      alt=""
      referrerPolicy="no-referrer"
    />
  );
}

/** Opens and closes its content by height; which flag opens it lives in the CSS. */
function Fold({
  className,
  row,
  children,
}: {
  className: string;
  row?: number;
  children: ReactNode;
}) {
  return (
    <div className={cn(styles.fold, className)} data-row={row}>
      <div>{children}</div>
    </div>
  );
}

/**
 * A proposal's funding: one bar in two colours, the funder's share first and then what the
 * community added, with a chip for each underneath in the same colours.
 */
function FundLine({ proposal, n }: { proposal: StoryProposal; n: number }) {
  const { orgs, people, orgTotal, peopleTotal, total } = fundingSplit(proposal);
  const pct = (part: number) => `${(part / total) * 100}%`;
  return (
    <div className={styles.fund} data-el={`fline${n}`}>
      <div className={styles.fline}>
        <span className={styles.fbar}>
          <i className={styles.fOrg} style={{ width: pct(orgTotal) }} />
          <i className={styles.fPpl} style={{ width: pct(peopleTotal) }} />
        </span>
        <span className={styles.amt}>
          <b data-amt={n - 1}>$0</b> raised
        </span>
        <span className={styles.fundBtn} data-el={`fund${n}`}>
          <span className={styles.go}>Fund</span>
          <span className={styles.done}>
            <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
            Funded
          </span>
        </span>
      </div>
      <div className={styles.split}>
        <span className={styles.sOrg}>
          <span className={styles.sFaces}>
            {orgs.map((f) => (
              <Face key={f.name} person={f} />
            ))}
          </span>
          {orgs.length === 1 ? 'Funder' : 'Funders'}
          <b>{formatDollars(orgTotal)}</b>
        </span>
        <span className={styles.plus}>+</span>
        <span className={styles.sPpl}>
          <span className={styles.sFaces}>
            {people.map((f, k) => (
              <span key={f.name} style={{ transitionDelay: `${150 + k * 150}ms` }}>
                <Face person={f} />
              </span>
            ))}
          </span>
          Community
          <b>+{formatDollars(peopleTotal)}</b>
        </span>
      </div>
    </div>
  );
}

/**
 * The replay's screen: a slice of ResearchHub drawn in HTML. It starts as the question box,
 * becomes the RFP feed with the drafted card, then fills with proposals, their peer reviews
 * and their funding. What shows when is set by the flags on the story root (see
 * `welcomeBeats.ts`); this component only lays it all out.
 */
export function WelcomeScreen() {
  return (
    <div className={styles.screen} aria-hidden="true">
      <div className={styles.scr} data-el="scr">
        <div className={styles.composer}>
          <h4>What should science find out next?</h4>
          <div className={styles.box} data-el="box">
            <span className={styles.ph}>Ask a question…</span>
            <span data-el="typed" />
            <span className={styles.caret} />
          </div>
          <div className={styles.crow}>
            <small>AI turns it into a request for proposals</small>
            <span className={styles.draftBtn} data-el="draft">
              <Sparkles className="h-3.5 w-3.5" />
              Draft with AI
            </span>
          </div>
        </div>

        <div className={styles.feed}>
          <div className={styles.rfp}>
            <div className={styles.cov}>
              <img src={STORY_RFP.cover} alt="" referrerPolicy="no-referrer" />
              <div className={styles.wait}>
                <span>
                  <Sparkles className="h-3.5 w-3.5" />
                  Drafting with AI…
                </span>
              </div>
            </div>
            <div className={styles.rhead}>
              <small>{STORY_RFP.org}</small>
              <b data-el="title" />
            </div>
            <Fold className={styles.descFold}>
              <div className={styles.rbody}>
                <span className={styles.aichip}>
                  <Sparkles className="h-3 w-3" />
                  Drafted with AI
                </span>
                <div className={styles.descWrap}>
                  <p className={styles.desc}>{STORY_RFP.description}</p>
                  <div className={styles.skel}>
                    <i style={{ width: '96%' }} />
                    <i style={{ width: '88%' }} />
                    <i style={{ width: '52%' }} />
                  </div>
                </div>
              </div>
            </Fold>

            <div className={styles.plist}>
              <Fold className={styles.pfold} row={0}>
                <div className={styles.plabel}>
                  Applicant proposals
                  <span className={styles.total}>
                    <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                    {formatDollars(TOTAL_RAISED)} funded
                  </span>
                </div>
              </Fold>
              {STORY_PROPOSALS.map((p, i) => (
                <Fold key={p.title} className={styles.pfold} row={i + 1}>
                  <div className={styles.prow} data-el={`prow${i + 1}`}>
                    <div className={styles.ptop}>
                      <img
                        className={styles.pthumb}
                        src={p.cover}
                        alt=""
                        style={{ objectPosition: p.coverPosition }}
                        referrerPolicy="no-referrer"
                      />
                      <div className={styles.pt}>
                        <b>{p.title}</b>
                        <div className={styles.pby}>
                          <Face person={p.author} />
                          <span>{p.author.name}</span>
                          <span className={styles.dot}>·</span>
                          <span className={styles.org}>{p.org}</span>
                          <span className={cn(styles.dot, styles.org)}>·</span>
                          <span>{p.date}</span>
                        </div>
                      </div>
                    </div>

                    <div className={styles.rline}>
                      <span className={styles.faces}>
                        {p.reviewers.slice(0, MAX_FACES).map((r, k) => (
                          <span key={r.name} style={{ transitionDelay: `${k * 90}ms` }}>
                            <Face person={r} />
                          </span>
                        ))}
                      </span>
                      <span className={styles.rating}>
                        <Star className="h-3.5 w-3.5" fill="currentColor" strokeWidth={0} />
                        {p.score.toFixed(1)}
                      </span>
                      <span className={styles.exN}>{p.reviewers.length} peer reviews</span>
                    </div>

                    <Fold className={styles.ffold}>
                      <FundLine proposal={p} n={i + 1} />
                    </Fold>
                  </div>
                </Fold>
              ))}
            </div>
          </div>

          <Fold className={styles.neighFold}>
            <div className={styles.neigh}>
              {STORY_NEIGHBOURS.map((n) => (
                <div key={n.title} className={styles.nb}>
                  <img src={n.cover} alt="" referrerPolicy="no-referrer" />
                  <span>
                    <b>{n.title}</b>
                    <small>{n.org}</small>
                  </span>
                </div>
              ))}
            </div>
          </Fold>
        </div>

        <div className={styles.cursor} data-el="cursor">
          <span className={styles.ring} />
          <svg viewBox="0 0 24 24" width="22" height="22">
            <path
              d="M5 3.2l13.6 9.1-6.1 1.2 3.4 6.6-2.5 1.3-3.4-6.7L5 18.6z"
              fill="#0b1530"
              stroke="#fff"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
