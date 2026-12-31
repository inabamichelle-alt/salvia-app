import { useRef, useState, type FormEvent } from 'react';
import {
  CalendarDays,
  CalendarPlus,
  List,
  Mail,
  Plus,
  Search,
  Settings,
  Trash2,
  Video,
} from 'lucide-react';
import { isSunday } from 'date-fns';
import {
  Button,
  Checkbox,
  Combobox,
  DatePicker,
  IconButton,
  Link,
  RadioGroup,
  SegmentedControl,
  Select,
  Switch,
  TextArea,
  TextField,
  Tooltip,
  useDensity,
  useToast,
  type ButtonVariant,
} from '@/shared/ui';
import { formatDateLong } from '@/shared/lib/format';
import { Section, Specimen, State, States, SubHeading } from './layout';
import { practitionerOptions } from './sampleData';

const variants: ButtonVariant[] = ['primary', 'secondary', 'ghost', 'destructive'];
const variantLabel: Record<ButtonVariant, string> = {
  primary: 'Book appointment',
  secondary: 'Reschedule',
  ghost: 'View details',
  destructive: 'Cancel visit',
};

function ButtonSpecimen() {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  return (
    <Specimen
      id="button"
      title="Button"
      description="Primary, secondary, ghost and destructive. Sizes sm, md, lg. One primary action per screen."
      a11y={[
        'Real <button> elements; visible 2px focus ring with 2px offset.',
        'Loading keeps the label, adds aria-busy and blocks clicks while staying focusable.',
        'Comfortable density keeps every size at 44px or taller.',
      ]}
    >
      {variants.map((v) => (
        <div key={v} className="flex flex-col gap-2">
          <SubHeading>{v[0]!.toUpperCase() + v.slice(1)}</SubHeading>
          <States>
            <State label="Default">
              <Button variant={v}>{variantLabel[v]}</Button>
            </State>
            <State label="Hover">
              <Button variant={v} data-force="hover">
                {variantLabel[v]}
              </Button>
            </State>
            <State label="Active">
              <Button variant={v} data-force="hover active">
                {variantLabel[v]}
              </Button>
            </State>
            <State label="Focus">
              <Button variant={v} data-force="focus">
                {variantLabel[v]}
              </Button>
            </State>
            <State label="Disabled">
              <Button variant={v} disabled>
                {variantLabel[v]}
              </Button>
            </State>
            <State label="Loading">
              <Button variant={v} loading>
                {variantLabel[v]}
              </Button>
            </State>
          </States>
        </div>
      ))}
      <div className="flex flex-col gap-2">
        <SubHeading>Sizes and icon</SubHeading>
        <States className="items-end">
          <State label="sm">
            <Button size="sm" iconLeft={Plus}>
              New
            </Button>
          </State>
          <State label="md">
            <Button size="md" iconLeft={CalendarPlus}>
              Add to calendar
            </Button>
          </State>
          <State label="lg">
            <Button size="lg">Confirm appointment</Button>
          </State>
          <State label="Destructive with icon">
            <Button variant="destructive" iconLeft={Trash2}>
              Delete
            </Button>
          </State>
        </States>
      </div>
      <div className="flex flex-col gap-2">
        <SubHeading>Try it</SubHeading>
        <div className="flex flex-wrap gap-3">
          <Button
            loading={loading}
            onClick={() => {
              setLoading(true);
              window.setTimeout(() => {
                setLoading(false);
                toast.show({ tone: 'success', title: 'Appointment confirmed' });
              }, 900);
            }}
          >
            Confirm appointment
          </Button>
        </div>
      </div>
    </Specimen>
  );
}

function IconButtonSpecimen() {
  const [pressed, setPressed] = useState(false);
  return (
    <Specimen
      id="icon-button"
      title="IconButton"
      description="Icon-only actions. A label is required; in compact density it also shows as a tooltip."
      a11y={[
        'aria-label is mandatory (TypeScript enforces it).',
        'Tooltip repeats the name, so it is not linked as a description.',
        'Comfortable: 44×44 target. Compact: 36×36 (≥ 24px, WCAG 2.5.8).',
      ]}
    >
      {(['ghost', 'secondary', 'primary'] as const).map((v) => (
        <div key={v} className="flex flex-col gap-2">
          <SubHeading>{v[0]!.toUpperCase() + v.slice(1)}</SubHeading>
          <States>
            <State label="Default">
              <IconButton variant={v} icon={Settings} label="Settings" tooltip={false} />
            </State>
            <State label="Hover">
              <IconButton
                variant={v}
                icon={Settings}
                label="Settings"
                tooltip={false}
                data-force="hover"
              />
            </State>
            <State label="Focus">
              <IconButton
                variant={v}
                icon={Settings}
                label="Settings"
                tooltip={false}
                data-force="focus"
              />
            </State>
            <State label="Disabled">
              <IconButton variant={v} icon={Settings} label="Settings" tooltip={false} disabled />
            </State>
            {v !== 'primary' && (
              <State label="Pressed">
                <IconButton
                  variant={v}
                  icon={Video}
                  label="Video visits only"
                  tooltip={false}
                  pressed
                />
              </State>
            )}
          </States>
        </div>
      ))}
      <div className="flex flex-col gap-2">
        <SubHeading>Try it (toggle, with tooltip)</SubHeading>
        <IconButton
          icon={Video}
          label="Video visits only"
          variant="secondary"
          tooltip
          pressed={pressed}
          onClick={() => setPressed((p) => !p)}
        />
      </div>
    </Specimen>
  );
}

function LinkSpecimen() {
  return (
    <Specimen
      id="link"
      title="Link"
      description="Inline links are underlined. Standalone links sit on their own line. External links open in a new tab and say so."
      a11y={[
        'Internal links use the router; external ones add “(opens in a new tab)” for screen readers.',
        'Underline thickens on hover, so state never relies on color alone.',
      ]}
    >
      <p className="max-w-prose text-body">
        Bring your Carte Vitale. You can <Link to="/styleguide#link">change your reminders</Link> at
        any time, or read the{' '}
        <Link href="https://www.w3.org/WAI/standards-guidelines/wcag/">
          accessibility guidelines
        </Link>
        .
      </p>
      <States>
        <State label="Standalone">
          <Link to="/styleguide#link" variant="standalone">
            See all practitioners
          </Link>
        </State>
        <State label="Hover">
          <Link to="/styleguide#link" variant="standalone" data-force="hover">
            See all practitioners
          </Link>
        </State>
        <State label="Focus">
          <Link to="/styleguide#link" variant="standalone" data-force="focus">
            See all practitioners
          </Link>
        </State>
        <State label="Inline hover">
          <Link to="/styleguide#link" data-force="hover">
            change your reminders
          </Link>
        </State>
      </States>
    </Specimen>
  );
}

function TextFieldSpecimen() {
  const toast = useToast();
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const next: typeof errors = {};
    if (!name) next.name = 'Enter the patient’s full name.';
    if (!email) next.email = 'Enter an email address.';
    else if (!/^\S+@\S+\.\S+$/.test(email)) next.email = 'Enter an email like name@example.com.';
    setErrors(next);
    // SDD §5.6: first invalid field receives focus on submit
    if (next.name) nameRef.current?.focus();
    else if (next.email) emailRef.current?.focus();
    else toast.show({ tone: 'success', title: 'Patient saved', description: `${name} was added.` });
  };

  return (
    <Specimen
      id="text-field"
      title="TextField"
      description="Visible label always. Hint above the field, error below it."
      a11y={[
        'Label linked with htmlFor; hint and error linked with aria-describedby.',
        'Errors set aria-invalid and are announced through a polite live region.',
        'On submit, the first invalid field receives focus.',
        'Mobile inputs use 16px text so iOS does not zoom.',
      ]}
    >
      <div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
        <TextField label="Default" placeholder="Name, specialty, practice" />
        <TextField
          label="With hint"
          hint="We’ll send your reminder to this number."
          placeholder="06 12 34 56 78"
          type="tel"
        />
        <TextField label="Hover" defaultValue="Léa Martin" data-force="hover" />
        <TextField label="Focus" defaultValue="Léa Martin" data-force="focus" />
        <TextField
          label="Error"
          defaultValue="lea.martin@"
          error="Enter an email like name@example.com."
        />
        <TextField label="Disabled" defaultValue="Centre de Santé Canal Saint-Martin" disabled />
        <TextField
          label="With icon"
          iconLeft={Search}
          placeholder="Search patients"
          type="search"
        />
        <TextField label="Required" required placeholder="Full name" />
      </div>
      <div className="flex flex-col gap-3">
        <SubHeading>Try it: submit empty to see validation</SubHeading>
        <form noValidate onSubmit={onSubmit} className="grid max-w-xl gap-4">
          <TextField
            ref={nameRef}
            name="name"
            label="Full name"
            required
            error={errors.name}
            autoComplete="name"
          />
          <TextField
            ref={emailRef}
            name="email"
            type="email"
            label="Email"
            required
            iconLeft={Mail}
            error={errors.email}
            autoComplete="email"
          />
          <Button type="submit" className="w-fit">
            Save patient
          </Button>
        </form>
      </div>
    </Specimen>
  );
}

function TextAreaSelectSpecimen() {
  return (
    <>
      <Specimen
        id="text-area"
        title="TextArea"
        description="Optional message to the practitioner, notes. Character count when there is a limit."
        a11y={['The counter is linked with aria-describedby, so it is read with the field.']}
      >
        <div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
          <TextArea
            label="Message to the practitioner"
            hint="Optional"
            maxLength={300}
            placeholder="Anything they should know before your visit?"
          />
          <TextArea
            label="Error"
            defaultValue=""
            error="Add a short reason so the practice can prepare."
          />
          <TextArea label="Disabled" defaultValue="Follow-up for blood test results." disabled />
        </div>
      </Specimen>
      <Specimen
        id="select"
        title="Select"
        description="Styled native select: the best keyboard, screen reader and mobile picker support."
      >
        <div className="grid gap-x-6 gap-y-5 md:grid-cols-3">
          <Select
            label="Visit type"
            placeholder="Choose a visit type"
            options={[
              { value: 'consult', label: 'Consultation · 20 min · €30' },
              { value: 'followup', label: 'Follow-up · 15 min · €30' },
              { value: 'sports', label: 'Sports certificate · 20 min · €30' },
            ]}
          />
          <Select
            label="Error"
            error="Choose a visit type."
            placeholder="Choose a visit type"
            options={[{ value: 'a', label: 'Consultation' }]}
          />
          <Select label="Disabled" disabled options={[{ value: 'a', label: 'Consultation' }]} />
        </div>
      </Specimen>
    </>
  );
}

function ComboboxSpecimen() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <Specimen
      id="combobox"
      title="Combobox"
      description="Searchable list. Ignores accents and case: “lea” finds “Léa”."
      a11y={[
        'ARIA 1.2 combobox: role=combobox, aria-expanded, aria-activedescendant, listbox of options.',
        '↓/↑ move, Enter selects, Esc closes (or clears), Tab leaves.',
        'Result count announced politely.',
      ]}
    >
      <div className="grid gap-x-6 gap-y-5 md:grid-cols-3">
        <Combobox
          label="Practitioner"
          placeholder="Type a name"
          options={practitionerOptions}
          value={value}
          onChange={setValue}
          hint="Try “ines” or “derma”."
        />
        <Combobox
          label="Focus"
          options={practitionerOptions}
          value="laurent"
          onChange={() => {}}
          data-force="focus"
        />
        <Combobox
          label="Error"
          options={practitionerOptions}
          value={null}
          onChange={() => {}}
          error="Choose a practitioner."
        />
        <Combobox
          label="Disabled"
          options={practitionerOptions}
          value="nguyen"
          onChange={() => {}}
          disabled
        />
      </div>
    </Specimen>
  );
}

function ChoiceSpecimen() {
  const [reminders, setReminders] = useState(true);
  const [who, setWho] = useState<string | null>('me');
  const [mode, setMode] = useState<string | null>(null);
  const [notify, setNotify] = useState(true);
  return (
    <>
      <Specimen
        id="checkbox"
        title="Checkbox"
        a11y={[
          'Native checkbox; the whole label row is the click target.',
          'Indeterminate is set on the DOM property, so it is announced as “mixed”.',
        ]}
      >
        <States className="gap-x-10">
          <State label="Unchecked">
            <Checkbox label="Send me reminders" />
          </State>
          <State label="Checked">
            <Checkbox label="Send me reminders" defaultChecked />
          </State>
          <State label="Indeterminate">
            <Checkbox label="Select all" indeterminate />
          </State>
          <State label="Hover">
            <Checkbox label="Send me reminders" data-force="hover" />
          </State>
          <State label="Focus">
            <Checkbox label="Send me reminders" data-force="focus" />
          </State>
          <State label="Disabled">
            <Checkbox label="Send me reminders" disabled />
          </State>
          <State label="Disabled checked">
            <Checkbox label="Send me reminders" disabled defaultChecked />
          </State>
        </States>
        <div className="grid gap-x-10 gap-y-4 md:grid-cols-2">
          <Checkbox
            label="I agree to receive reminders"
            description="By SMS and email, 24 h before the visit. You can turn this off in Account."
            checked={reminders}
            onChange={(e) => setReminders(e.target.checked)}
          />
          <Checkbox label="I have read the privacy notice" error="Please confirm to continue." />
        </div>
      </Specimen>

      <Specimen
        id="radio-group"
        title="Radio group"
        a11y={['Fieldset + legend. Arrow keys move and select within the group; Tab leaves it.']}
      >
        <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
          <RadioGroup
            label="Who is this appointment for?"
            value={who}
            onChange={setWho}
            options={[
              { value: 'me', label: 'Me', description: 'Léa Martin' },
              { value: 'hugo', label: 'Hugo', description: 'Son, 7' },
              { value: 'jean', label: 'Jean', description: 'Father, 68' },
              { value: 'new', label: 'Add a relative', disabled: true },
            ]}
          />
          <div className="flex flex-col gap-6">
            <RadioGroup
              label="Visit mode"
              orientation="horizontal"
              value={mode}
              onChange={setMode}
              required
              error={mode ? undefined : 'Choose how you want to see the practitioner.'}
              options={[
                { value: 'in_person', label: 'In person' },
                { value: 'video', label: 'Video' },
              ]}
            />
            <RadioGroup
              label="Focus"
              orientation="horizontal"
              value="a"
              onChange={() => {}}
              data-force="focus"
              options={[
                { value: 'a', label: 'Yes' },
                { value: 'b', label: 'No' },
              ]}
            />
          </div>
        </div>
      </Specimen>

      <Specimen
        id="switch"
        title="Switch"
        description="Instant on/off settings. For choices that need confirmation, use a checkbox."
        a11y={[
          'Checkbox with role=switch: Space toggles; read as “on/off”. The whole row is clickable.',
        ]}
      >
        <div className="grid max-w-xl gap-1">
          <Switch
            label="Appointment reminders"
            description="SMS and email, 24 h before"
            checked={notify}
            onChange={(e) => setNotify(e.target.checked)}
          />
          <Switch label="New messages" defaultChecked={false} />
          <Switch label="Hover" data-force="hover" />
          <Switch label="Focus" data-force="focus" defaultChecked />
          <Switch label="Disabled (off)" disabled />
          <Switch label="Disabled (on)" disabled defaultChecked />
        </div>
      </Specimen>
    </>
  );
}

function DateAndSegmentSpecimen() {
  const density = useDensity();
  const [date, setDate] = useState<Date | null>(null);
  const [view, setView] = useState<'day' | 'week' | 'side'>('week');
  const [list, setList] = useState<'upcoming' | 'past'>('upcoming');
  const today = new Date();
  return (
    <>
      <Specimen
        id="date-picker"
        title="DatePicker"
        description="Simple month grid, Monday first. Past days and Sundays are unavailable in this example."
        a11y={[
          'One day is tabbable at a time (roving tabindex).',
          '←/→ day, ↑/↓ week, Home/End week, PageUp/PageDown month, Shift+PageUp/PageDown year.',
          'Each day is read in full: “Tuesday 14 January 2026, today”. Unavailable days stay reachable and say so.',
          'Today: outline + bold. Selected: filled. Unavailable: struck through.',
        ]}
      >
        <div className="flex flex-wrap items-start gap-8">
          <DatePicker
            label="Choose a date"
            value={date}
            onChange={setDate}
            min={today}
            isDateDisabled={isSunday}
            density={density}
          />
          <p className="text-body text-text-secondary" aria-live="polite">
            {date ? (
              <>
                Selected: <strong className="font-medium text-text">{formatDateLong(date)}</strong>
              </>
            ) : (
              'No date selected yet.'
            )}
          </p>
        </div>
      </Specimen>

      <Specimen
        id="segmented-control"
        title="SegmentedControl"
        description="Switches between views of the same content."
        a11y={[
          'Radio group under the hood: arrow keys move the selection.',
          'Selected segment is raised (surface + shadow), not just recoloured.',
        ]}
      >
        <States className="gap-x-10">
          <State label="With icons">
            <SegmentedControl
              label="Agenda view"
              value={view}
              onChange={setView}
              options={[
                { value: 'day', label: 'Day', icon: List },
                { value: 'week', label: 'Week', icon: CalendarDays },
                { value: 'side', label: 'Side by side' },
              ]}
            />
          </State>
          <State label="Text only">
            <SegmentedControl
              label="Appointments"
              value={list}
              onChange={setList}
              options={[
                { value: 'upcoming', label: 'Upcoming' },
                { value: 'past', label: 'Past' },
              ]}
            />
          </State>
          <State label="Focus">
            <SegmentedControl
              label="Focus example"
              value="upcoming"
              onChange={() => {}}
              data-force="focus"
              options={[
                { value: 'upcoming', label: 'Upcoming' },
                { value: 'past', label: 'Past' },
              ]}
            />
          </State>
          <State label="Disabled option">
            <SegmentedControl
              label="Disabled example"
              value="a"
              onChange={() => {}}
              options={[
                { value: 'a', label: 'In person' },
                { value: 'b', label: 'Video', disabled: true },
              ]}
            />
          </State>
        </States>
      </Specimen>
    </>
  );
}

function TooltipSpecimen() {
  return (
    <Specimen
      id="tooltip"
      title="Tooltip"
      description="Short hints on hover and keyboard focus. Never the only place for essential information."
      a11y={[
        'Shows on hover (300ms delay) and on keyboard focus; Esc hides it without closing the surrounding dialog.',
        'Stays open while the pointer is over it (WCAG 1.4.13).',
        'Linked with aria-describedby unless it repeats the accessible name.',
      ]}
    >
      <States className="gap-x-10 pt-10">
        <State label="Visible">
          <Tooltip content="Patients can book online" open>
            <Button variant="secondary" size="sm">
              Online booking
            </Button>
          </Tooltip>
        </State>
        <State label="Try it">
          <Tooltip content="Keyboard shortcut: N">
            <Button size="sm" iconLeft={Plus}>
              New appointment
            </Button>
          </Tooltip>
        </State>
      </States>
    </Specimen>
  );
}

export function ComponentsForms() {
  return (
    <Section
      id="actions-and-inputs"
      title="Actions and inputs"
      description="Use the density switch at the top to compare the comfortable (mobile) and compact (desktop) versions."
    >
      <ButtonSpecimen />
      <IconButtonSpecimen />
      <LinkSpecimen />
      <TextFieldSpecimen />
      <TextAreaSelectSpecimen />
      <ComboboxSpecimen />
      <ChoiceSpecimen />
      <DateAndSegmentSpecimen />
      <TooltipSpecimen />
    </Section>
  );
}
