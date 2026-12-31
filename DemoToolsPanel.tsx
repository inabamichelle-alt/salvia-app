import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CalendarPlus, Clock, MessageSquarePlus, RotateCcw } from 'lucide-react';
import { CLOCK_PRESETS, hhmm, parseHhmm, type ClockPreset } from '@/shared/data/clock';
import { useDb } from '@/shared/data/store';
import { useNow } from '@/shared/hooks/useNow';
import { formatTime } from '@/shared/lib/format';
import { Banner, Button, Select, Switch, TextField } from '@/shared/ui';
import { hubCopy } from './copy';
import { messageRecipients, simulateOnlineBooking, simulatePatientMessage } from './demoActions';

const copy = hubCopy.demo;

function Group({
  title,
  children,
  level = 3,
}: {
  title: string;
  children: ReactNode;
  level?: 2 | 3;
}) {
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <section className="flex flex-col gap-3 border-b border-border pb-6 last:border-b-0 last:pb-0">
      <Heading className="text-body font-semibold text-text">{title}</Heading>
      {children}
    </section>
  );
}

interface DemoToolsPanelProps {
  /**
   * Replace the default "Simulate" actions (online booking, patient message),
   * e.g. with practice-side actions in the patient app. Gets the status setter.
   */
  simulate?: { title: string; render: (setStatus: (message: string) => void) => ReactNode };
  /** Heading level of the group titles: 3 inside a panel (default), 2 on a page of its own. */
  headingLevel?: 2 | 3;
  /** Who "Patient message" goes to at first (Salvia Pro: the tab's own profile). */
  defaultRecipient?: string;
}

/**
 * Demo tools (SDD §10.5). Used in the floating Demo controls (hub, Salvia Pro)
 * and in the patient app under Account → Demo tools.
 */
export function DemoToolsPanel({
  simulate,
  headingLevel = 3,
  defaultRecipient,
}: DemoToolsPanelProps = {}) {
  const practitioners = useDb((s) => s.practitioners);
  const recipients = useMemo(() => messageRecipients(practitioners), [practitioners]);
  const [recipient, setRecipient] = useState(() => defaultRecipient ?? recipients[0]?.value ?? '');
  const clock = useDb((s) => s.demo.clock);
  const failNext = useDb((s) => s.demo.failNextRequest);
  const setDemoTime = useDb((s) => s.setDemoTime);
  const current = useNow(15_000);
  const [custom, setCustom] = useState('');
  const [customError, setCustomError] = useState('');
  const customRef = useRef<HTMLInputElement>(null);
  const setFailNextRequest = useDb((s) => s.setFailNextRequest);
  const resetData = useDb((s) => s.resetData);
  const [status, setStatus] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const resetRef = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);

  // Move focus into the confirmation, and back to "Reset all data" when it closes.
  useEffect(() => {
    if (confirmReset) confirmRef.current?.focus();
    else if (wasConfirming.current) resetRef.current?.focus();
    wasConfirming.current = confirmReset;
  }, [confirmReset]);

  const jump = (minutes: number) => {
    setDemoTime(minutes);
    setStatus(copy.timeDone(hhmm(minutes)));
  };

  const submitCustom = () => {
    const minutes = parseHhmm(custom);
    if (minutes === null) {
      setCustomError(copy.timeCustomError);
      customRef.current?.focus();
      return;
    }
    setCustomError('');
    jump(minutes);
  };

  return (
    <div className="flex flex-col gap-6">
      <p role="status" className="min-h-6 text-body-sm text-text-secondary empty:min-h-0">
        {status}
      </p>

      <Group level={headingLevel} title={simulate?.title ?? copy.simulateTitle}>
        {simulate ? (
          simulate.render(setStatus)
        ) : (
          <>
            <div className="flex flex-col gap-1">
              <Button
                variant="secondary"
                iconLeft={CalendarPlus}
                aria-describedby="demo-booking-hint"
                onClick={() => setStatus(simulateOnlineBooking().message)}
              >
                {copy.booking}
              </Button>
              <p id="demo-booking-hint" className="text-body-sm text-text-secondary">
                {copy.bookingHint}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Select
                label={copy.messageTo}
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                options={recipients}
              />
              <Button
                variant="secondary"
                iconLeft={MessageSquarePlus}
                aria-describedby="demo-message-hint"
                onClick={() => setStatus(simulatePatientMessage(recipient).message)}
              >
                {copy.message}
              </Button>
              <p id="demo-message-hint" className="text-body-sm text-text-secondary">
                {copy.messageHint}
              </p>
            </div>
          </>
        )}
      </Group>

      <Group level={headingLevel} title={copy.networkTitle}>
        <Switch
          label={copy.networkLabel}
          description={copy.networkHint}
          checked={failNext}
          onChange={(e) => {
            setFailNextRequest(e.target.checked);
            setStatus(e.target.checked ? copy.networkOn : copy.networkOff);
          }}
        />
      </Group>

      <Group level={headingLevel} title={copy.timeTitle}>
        <p className="flex items-center gap-2 text-body-sm font-medium text-text">
          <Clock aria-hidden="true" className="size-4 shrink-0 text-text-secondary" />
          {clock.mode === 'demo'
            ? copy.timeNowDemo(formatTime(current))
            : copy.timeNowReal(formatTime(current))}
        </p>
        <div role="group" aria-label={copy.timePresetsLabel} className="grid grid-cols-2 gap-2">
          {(Object.keys(CLOCK_PRESETS) as ClockPreset[]).map((preset) => (
            <Button
              key={preset}
              variant="secondary"
              size="sm"
              onClick={() => jump(CLOCK_PRESETS[preset])}
            >
              {copy.times[preset]} {hhmm(CLOCK_PRESETS[preset])}
            </Button>
          ))}
        </div>
        <form
          noValidate
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submitCustom();
          }}
        >
          <TextField
            ref={customRef}
            type="time"
            label={copy.timeCustom}
            hint={copy.timeCustomHint}
            error={customError || undefined}
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
          />
          <Button type="submit" variant="secondary" size="sm" className="self-start">
            {copy.timeCustomSet}
          </Button>
        </form>
        <Button
          variant="ghost"
          size="sm"
          aria-describedby="demo-time-hint"
          onClick={() => {
            setDemoTime(null);
            setStatus(copy.timeLive);
          }}
        >
          {copy.timeReal}
        </Button>
        <p id="demo-time-hint" className="text-body-sm text-text-secondary">
          {copy.timeHint}
        </p>
      </Group>

      <Group level={headingLevel} title={copy.resetTitle}>
        {confirmReset ? (
          <Banner
            tone="warning"
            title={copy.resetConfirmTitle}
            action={
              <>
                <Button
                  variant="destructive"
                  size="sm"
                  ref={confirmRef}
                  onClick={() => {
                    resetData();
                    setConfirmReset(false);
                    setStatus(copy.resetDone);
                  }}
                >
                  {copy.resetConfirm}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                  {copy.resetCancel}
                </Button>
              </>
            }
          >
            {copy.resetConfirmBody}
          </Banner>
        ) : (
          <div className="flex flex-col gap-1">
            <Button
              ref={resetRef}
              variant="secondary"
              iconLeft={RotateCcw}
              aria-describedby="demo-reset-hint"
              onClick={() => setConfirmReset(true)}
            >
              {copy.reset}
            </Button>
            <p id="demo-reset-hint" className="text-body-sm text-text-secondary">
              {copy.resetHint}
            </p>
          </div>
        )}
      </Group>
    </div>
  );
}
