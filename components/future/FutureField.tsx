import { useEffect, useMemo, useRef, useState, type ComponentType, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Check, ChevronDown, Plus } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { useRotatingExample } from '@/components/Home/useRotatingExample';
import { useFutureResponse } from '@/hooks/useFutureResponse';
import { plates, type Edition } from '@/components/future/editions';
import StarSailSky from '@/components/future/art/StarSailSky';
import css from './FutureField.module.css';

function useArtworkStep(complete: boolean) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (complete) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const timers = [650, 3950, 7250].map((ms, i) => window.setTimeout(() => setStep(i + 1), ms));
    function settle() {
      if (motion.matches) {
        timers.forEach(window.clearTimeout);
        setStep(3);
      }
    }
    settle();
    motion.addEventListener('change', settle);
    return () => {
      timers.forEach(window.clearTimeout);
      motion.removeEventListener('change', settle);
    };
  }, [complete]);
  return complete ? 3 : step;
}

function IdeaInput({
  examples,
  value,
  onChange,
  disabled,
}: {
  examples: readonly string[];
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const { placeholder, stop } = useRotatingExample(examples);
  return (
    <textarea
      className={css.ideaInput}
      aria-label="Your field note"
      rows={2}
      required
      disabled={disabled}
      placeholder={placeholder}
      onFocus={stop}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

export default function FutureField({
  edition,
  Art,
}: {
  edition: Edition;
  Art: ComponentType<{ step: number; complete: boolean }>;
}) {
  const plate = plates[edition];
  const router = useRouter();
  const { review, ready, stage, busy, error, idea, setIdea, submit, skip } =
    useFutureResponse(edition);
  const complete = stage !== 'idea';
  const step = useArtworkStep(complete);
  const illustration = useMemo(
    () => <Art step={step} complete={complete} />,
    [Art, step, complete]
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const lastStage = useRef(stage);

  useEffect(() => {
    if (stage !== lastStage.current) {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    lastStage.current = stage;
  }, [stage]);

  function sendContact(event: FormEvent) {
    event.preventDefault();
    void submit({ name: name.trim(), email: email.trim() });
  }

  return (
    <main className={css.field} data-edition={edition} data-complete={complete}>
      <div className={css.sky} aria-hidden="true">
        {edition === 'constellation' && <StarSailSky />}
      </div>
      <header className={css.header}>
        <div className={css.masthead}>
          <Logo variant="white" size={{ width: 117, height: 27 }} loading="eager" />
          <span className={css.mastRule} />
          <span className={css.publication}>Possible Worlds</span>
        </div>
      </header>

      <div className={css.exhibit}>
        <figure className={css.figure}>
          <div
            className={css.illustration}
            role="img"
            aria-label={complete ? plate.reveal : plate.art}
          >
            {illustration}
          </div>
          <figcaption className={css.caption}>
            <div className={css.pips} aria-hidden="true">
              {[1, 2, 3].map((i) => (
                <i key={i} data-lit={step >= i} />
              ))}
              <i className={css.finalPip} data-lit={complete} />
            </div>
            <div key={complete ? 'final' : step} className={css.plateNote}>
              <span className={css.micro}>
                {complete
                  ? 'Final piece  /  Your idea'
                  : step
                    ? `Example idea  /  0${step}`
                    : 'A study in possibility'}
              </span>
              <span className={css.quotation}>
                {complete
                  ? `“${idea.trim()}”`
                  : step
                    ? `“${plate.examples[step - 1]}”`
                    : plate.opening}
              </span>
            </div>
          </figcaption>
        </figure>

        <section className={css.copy} aria-labelledby="future-heading">
          {complete && (
            <div className={`${css.eyebrow} ${css.micro}`}>
              <span /> A note from you
            </div>
          )}
          <h1 id="future-heading" tabIndex={-1} ref={heading} className={css.headline}>
            {complete ? (
              <>
                The future has<em>your mark.</em>
              </>
            ) : (
              <>
                What future<em>would you build?</em>
              </>
            )}
          </h1>
          {!complete ? (
            <>
              <p className={css.intro}>
                Imagine one thing science could make possible.
                <br />
                What would it be?
              </p>
              <form
                className={css.ideaForm}
                onSubmit={(event) => {
                  event.preventDefault();
                  void submit({ idea });
                }}
              >
                <IdeaInput
                  examples={plate.examples}
                  value={idea}
                  onChange={setIdea}
                  disabled={!ready || busy}
                />
                <button className={css.cta} disabled={!ready || busy || !idea.trim()}>
                  {busy ? 'Sending…' : 'Add my idea'} <ArrowUpRight size={17} />
                </button>
              </form>
            </>
          ) : stage === 'contact' ? (
            <>
              <p className={css.intro}>Thank you for adding the last piece.</p>
              <form className={`${css.paper} ${css.contact}`} onSubmit={sendContact}>
                <div className={css.formBar}>
                  <h2>Stay in touch?</h2>
                  <span className={css.micro}>Optional</span>
                </div>
                <p>Leave a name, an email, or both for a follow-up after the event.</p>
                <div className={css.inputs}>
                  <label>
                    Name
                    <input
                      name="name"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </label>
                  <label>
                    Email
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </label>
                </div>
                <div className={css.actions}>
                  <button className={css.skip} type="button" disabled={busy} onClick={skip}>
                    Skip for now
                  </button>
                  <button className={css.cta} disabled={busy || (!name.trim() && !email.trim())}>
                    {busy ? 'Sending…' : 'Send details'} <ArrowUpRight size={17} />
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className={css.finished}>
              <p className={css.intro}>Thank you for imagining what comes next with us.</p>
              <div className={css.receipt}>
                <span className={css.micro}>
                  <Check size={14} /> Your field note
                </span>
                <blockquote>“{idea.trim()}”</blockquote>
              </div>
            </div>
          )}
          {error && (
            <p className={css.error} role="alert">
              {error}
            </p>
          )}
        </section>
      </div>

      <footer className={css.footer}>
        <span className={css.plateLabel}>
          <Plus size={14} strokeWidth={1.4} /> Plate {plate.number} <b>/</b>{' '}
          <span>{plate.title}</span>
        </span>
        {review ? (
          <label className={css.editions}>
            Browse editions <ChevronDown size={13} aria-hidden="true" />
            <select
              aria-label="Preview another edition"
              disabled={!ready}
              value={edition}
              onChange={(event) => {
                const next = plates[event.target.value as Edition];
                router.push(`${next.path}?preview=1`);
              }}
            >
              {Object.entries(plates).map(([id, other]) => (
                <option key={id} value={id}>
                  {other.number} · {other.title}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span className={css.medium}>
            {plate.medium} <Plus size={14} strokeWidth={1.4} />
          </span>
        )}
      </footer>
    </main>
  );
}
