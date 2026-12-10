import { useEffect, useMemo, useRef, useState, type ComponentType, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Check, ChevronDown } from 'lucide-react';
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
    const timers = [650, 3950, 7250].map((ms, i) =>
      window.setTimeout(() => setStep((s) => Math.max(s, i + 1)), ms)
    );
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
  const { review, ready, stage, busy, error, idea, setIdea, submit, skip, another } =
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
        </figure>

        <section className={css.copy} aria-labelledby="future-heading">
          <h1 id="future-heading" tabIndex={-1} ref={heading} className={css.headline}>
            {complete ? (
              <>
                Thank you<em>for your idea.</em>
              </>
            ) : (
              <>
                What future<em>would you build?</em>
              </>
            )}
          </h1>
          <p className={css.intro}>
            {!complete ? (
              <>
                Imagine one thing science could make possible.
                <br />
                What would it be?
              </>
            ) : stage === 'contact' ? (
              <>
                Want to hear where it leads? We’ll share
                <br />
                what everyone imagined after the event.
              </>
            ) : (
              <>
                It’s part of the picture now.
                <br />
                Have another?
              </>
            )}
          </p>
          {!complete ? (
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
          ) : stage === 'contact' ? (
            <form className={css.ideaForm} onSubmit={sendContact}>
              <div className={`${css.paper} ${css.contact}`}>
                <div className={css.inputs}>
                  <input
                    name="name"
                    aria-label="Name"
                    placeholder="Name"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                  <input
                    name="email"
                    type="email"
                    aria-label="Email"
                    placeholder="Email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div className={css.actions}>
                <button className={css.skip} type="button" disabled={busy} onClick={skip}>
                  No thanks
                </button>
                <button className={css.cta} disabled={busy || (!name.trim() && !email.trim())}>
                  {busy ? 'Sending…' : 'Keep me posted'} <ArrowUpRight size={17} />
                </button>
              </div>
            </form>
          ) : (
            <div className={css.ideaForm}>
              <div className={css.receipt}>
                <span className={css.micro}>
                  <Check size={14} /> Your idea
                </span>
                <blockquote>“{idea.trim()}”</blockquote>
              </div>
              <button className={css.cta} type="button" onClick={another}>
                Add another idea <ArrowUpRight size={17} />
              </button>
            </div>
          )}
          {error && (
            <p className={css.error} role="alert">
              {error}
            </p>
          )}
        </section>
      </div>

      {review && (
        <footer className={css.footer}>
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
        </footer>
      )}
    </main>
  );
}
