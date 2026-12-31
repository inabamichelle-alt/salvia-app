import { useMemo, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  CalendarDays,
  CalendarX,
  FileText,
  Globe,
  MapPin,
  MessageCircle,
  RefreshCw,
  Stethoscope,
  Video,
} from 'lucide-react';
import { addDays, setHours, setMinutes, startOfDay } from 'date-fns';
import {
  Avatar,
  Badge,
  Banner,
  BottomSheet,
  Button,
  Card,
  Chip,
  CountBadge,
  Drawer,
  EmptyState,
  FilterChip,
  ListItem,
  Modal,
  Pagination,
  PhoneFrame,
  RadioGroup,
  Skeleton,
  SkeletonGroup,
  SkeletonText,
  StatusBadge,
  Stepper,
  Table,
  Tabs,
  TextArea,
  TextField,
  TimeSlotButton,
  stretchedLink,
  statusMap,
  useToast,
  type Column,
  type MotiveColor,
  type StatusKey,
  type Tone,
} from '@/shared/ui';
import { formatDayLong } from '@/shared/lib/format';
import { Section, Specimen, State, States, SubHeading } from './layout';
import { samplePatients, type SamplePatient } from './sampleData';

const motives: MotiveColor[] = ['sage', 'apricot', 'lavender', 'sky', 'sand', 'rose'];
const tones: Tone[] = ['neutral', 'primary', 'accent', 'success', 'warning', 'error', 'info'];

/* ------------------------------------------------------------------ */

function ChipSpecimen() {
  const [filters, setFilters] = useState({ today: true, video: false, english: false });
  const [tags, setTags] = useState(['Allergy: penicillin', 'New patient', 'Prefers SMS']);
  return (
    <Specimen
      id="chip"
      title="Chip and FilterChip"
      description="Chips label things; filter chips toggle a filter."
      a11y={[
        'FilterChip is a toggle button with aria-pressed. Selected adds a check icon, not only color.',
        'Remove buttons are named “Remove {tag}”. Comfortable chips have a 44px hit area.',
      ]}
    >
      <div className="flex flex-col gap-2">
        <SubHeading>Chips</SubHeading>
        <div className="flex flex-wrap gap-2">
          {tags.map((t) => (
            <Chip
              key={t}
              onRemove={() => setTags((list) => list.filter((x) => x !== t))}
              removeLabel={t}
            >
              {t}
            </Chip>
          ))}
          <Chip icon={Globe}>French, English, Arabic</Chip>
          {tags.length < 3 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setTags(['Allergy: penicillin', 'New patient', 'Prefers SMS'])}
            >
              Reset tags
            </Button>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <SubHeading>Filter chips</SubHeading>
        <div className="flex flex-wrap gap-2">
          <FilterChip
            selected={filters.today}
            onSelectedChange={(v) => setFilters((f) => ({ ...f, today: v }))}
            icon={CalendarDays}
          >
            Today
          </FilterChip>
          <FilterChip
            selected={filters.video}
            onSelectedChange={(v) => setFilters((f) => ({ ...f, video: v }))}
            icon={Video}
          >
            Video
          </FilterChip>
          <FilterChip
            selected={filters.english}
            onSelectedChange={(v) => setFilters((f) => ({ ...f, english: v }))}
          >
            Speaks English
          </FilterChip>
        </div>
        <States>
          <State label="Hover">
            <FilterChip selected={false} onSelectedChange={() => {}} data-force="hover">
              Next 3 days
            </FilterChip>
          </State>
          <State label="Focus">
            <FilterChip selected onSelectedChange={() => {}} data-force="focus">
              Next 3 days
            </FilterChip>
          </State>
          <State label="Disabled">
            <FilterChip selected={false} onSelectedChange={() => {}} disabled>
              Next 3 days
            </FilterChip>
          </State>
        </States>
      </div>
    </Specimen>
  );
}

function BadgeSpecimen() {
  return (
    <Specimen
      id="badge"
      title="Badge and StatusBadge"
      description="Every status is color + icon + text."
      a11y={[
        'CountBadge shows a number visually and reads a full phrase, e.g. “3 unread messages”.',
      ]}
    >
      <div className="flex flex-col gap-2">
        <SubHeading>Tones</SubHeading>
        <div className="flex flex-wrap gap-2">
          {tones.map((t) => (
            <Badge key={t} tone={t}>
              {t[0]!.toUpperCase() + t.slice(1)}
            </Badge>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <SubHeading>Statuses</SubHeading>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(statusMap) as StatusKey[]).map((s) => (
            <StatusBadge key={s} status={s} />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <SubHeading>Count</SubHeading>
        <div className="flex flex-wrap items-center gap-4 text-body-sm">
          <span className="inline-flex items-center gap-2">
            Messages <CountBadge count={3} label="3 unread messages" />
          </span>
          <span className="inline-flex items-center gap-2">
            Documents <CountBadge count={124} label="124 new documents" />
          </span>
        </div>
      </div>
    </Specimen>
  );
}

function AvatarCardSpecimen() {
  return (
    <>
      <Specimen
        id="avatar"
        title="Avatar"
        description="Initials on a soft motive color. No photos of people."
        a11y={[
          'Decorative (aria-hidden) when the name is shown next to it; otherwise role=img with the name.',
        ]}
      >
        <div className="flex flex-wrap items-end gap-4">
          <Avatar name="Dr. Camille Laurent" size="sm" />
          <Avatar name="Dr. Camille Laurent" size="md" />
          <Avatar name="Dr. Camille Laurent" size="lg" labelled />
        </div>
        <div className="flex flex-wrap gap-3">
          {motives.map((m, i) => (
            <Avatar key={m} name={samplePatients[i]!.name} color={m} labelled />
          ))}
        </div>
      </Specimen>

      <Specimen
        id="card"
        title="Card"
        description="16px padding on mobile, 24px on desktop. Elevated, outlined, subtle and accent variants."
        a11y={[
          'Clickable cards keep one real link inside and stretch its hit area; focus ring shows on the whole card.',
        ]}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <p className="font-semibold">Elevated</p>
            <p className="text-body-sm text-text-secondary">Default card with shadow-1.</p>
          </Card>
          <Card variant="outlined">
            <p className="font-semibold">Outlined</p>
            <p className="text-body-sm text-text-secondary">Border instead of shadow.</p>
          </Card>
          <Card variant="subtle">
            <p className="font-semibold">Subtle</p>
            <p className="text-body-sm text-text-secondary">For grouped sections.</p>
          </Card>
          <Card variant="accent" interactive>
            <p className="text-caption font-medium uppercase tracking-wide text-accent-text">
              Next appointment
            </p>
            <h4 className="mt-1 text-h3">
              <RouterLink to="/styleguide#card" className={stretchedLink}>
                Dr. Camille Laurent
              </RouterLink>
            </h4>
            <p className="text-body-sm text-accent-text">Thursday at 09:30 · Consultation</p>
          </Card>
        </div>
        <States>
          <State label="Interactive hover" className="w-full max-w-sm">
            <Card interactive data-force="hover" className="w-full">
              <p className="font-semibold">Dr. Sofia Haddad</p>
              <p className="text-body-sm text-text-secondary">Pediatrician · Paris 10e</p>
            </Card>
          </State>
          <State label="Interactive focus" className="w-full max-w-sm">
            <Card interactive data-force="focus" className="w-full">
              <p className="font-semibold">Dr. Sofia Haddad</p>
              <p className="text-body-sm text-text-secondary">Pediatrician · Paris 10e</p>
            </Card>
          </State>
        </States>
      </Specimen>
    </>
  );
}

function ListItemSpecimen() {
  const toast = useToast();
  const [selected, setSelected] = useState('moreau');
  return (
    <Specimen
      id="list-item"
      title="ListItem"
      description="Lists over tables on mobile. Links show a chevron."
      a11y={[
        'Renders a link, a button or plain content; always inside a <ul>.',
        'Selected items use aria-pressed (buttons) or aria-current (links).',
      ]}
    >
      <ul className="flex max-w-xl flex-col gap-1">
        <li>
          <ListItem
            to="/styleguide#list-item"
            leading={<Avatar name="Dr. Camille Laurent" />}
            title="Dr. Camille Laurent"
            description="General practitioner · Paris 10e"
          />
        </li>
        <li>
          <ListItem
            onClick={() => setSelected('haddad')}
            selected={selected === 'haddad'}
            leading={<Avatar name="Dr. Sofia Haddad" color="rose" />}
            title="Dr. Sofia Haddad"
            description="Pediatrician · tap to select"
          />
        </li>
        <li>
          <ListItem
            onClick={() => setSelected('moreau')}
            selected={selected === 'moreau'}
            leading={<Avatar name="Inès Moreau" color="lavender" />}
            title="Inès Moreau"
            description="Physiotherapist · tap to select"
          />
        </li>
        <li>
          <ListItem
            onClick={() =>
              toast.show({
                title: 'Prescription opened',
                description: 'The document viewer arrives in a later phase.',
              })
            }
            leading={
              <span className="flex size-10 items-center justify-center rounded-full bg-info-soft text-info">
                <FileText aria-hidden="true" className="size-icon-sm" />
              </span>
            }
            title="Prescription"
            description="Dr. Camille Laurent"
            meta="28/11/2026"
          />
        </li>
        <li>
          <ListItem
            title="Hover"
            description="Forced hover state"
            data-force="hover"
            onClick={() => {}}
          />
        </li>
        <li>
          <ListItem
            title="Focus"
            description="Forced focus state"
            data-force="focus"
            onClick={() => {}}
          />
        </li>
        <li>
          <ListItem
            title="Disabled"
            description="Not available right now"
            disabled
            onClick={() => {}}
          />
        </li>
      </ul>
    </Specimen>
  );
}

function EmptySkeletonSpecimen() {
  const [loading, setLoading] = useState(false);
  const run = () => {
    setLoading(true);
    window.setTimeout(() => setLoading(false), 1200);
  };
  return (
    <>
      <Specimen
        id="empty-state"
        title="EmptyState"
        description="Calm wording and a clear next step."
      >
        <Card variant="subtle" padded={false}>
          <EmptyState
            headingLevel={4}
            icon={CalendarX}
            title="Nothing planned"
            description="Book your next visit when you need it."
            action={<Button iconLeft={Stethoscope}>Find a practitioner</Button>}
          />
        </Card>
      </Specimen>
      <Specimen
        id="skeleton"
        title="Skeleton"
        description="Loading placeholders (300–600ms simulated delay in the apps)."
        a11y={[
          'Shapes are aria-hidden; the group has role=status, aria-busy and a hidden “Loading…” label.',
          'The pulse stops with reduced motion.',
        ]}
      >
        <Button
          variant="secondary"
          iconLeft={RefreshCw}
          onClick={run}
          className="w-fit"
          disabled={loading}
        >
          Reload results
        </Button>
        <div className="max-w-md">
          {loading ? (
            <SkeletonGroup label="Loading practitioners">
              <Card className="flex items-center gap-3">
                <Skeleton shape="circle" className="size-10 shrink-0" />
                <span className="flex-1">
                  <SkeletonText lines={2} />
                </span>
              </Card>
            </SkeletonGroup>
          ) : (
            <Card className="flex items-center gap-3">
              <Avatar name="Dr. Thomas Nguyen" color="sky" />
              <span className="flex flex-col">
                <span className="font-medium">Dr. Thomas Nguyen</span>
                <span className="text-body-sm text-text-secondary">
                  Dermatologist · next slot today 16:15
                </span>
              </span>
            </Card>
          )}
        </div>
      </Specimen>
    </>
  );
}

function FeedbackSpecimen() {
  const toast = useToast();
  const [showBanner, setShowBanner] = useState(true);
  return (
    <>
      <Specimen
        id="toast"
        title="Toast"
        description="Short confirmations and live updates, bottom of the screen."
        a11y={[
          'Announced through a polite live region.',
          'Pauses while hovered or focused; toasts with an action stay until dismissed (no time limits, SDD §5.13).',
        ]}
      >
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() =>
              toast.show({
                tone: 'success',
                title: 'Appointment confirmed',
                description: 'You’ll get a reminder 24 h before.',
              })
            }
          >
            Success
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast.show({
                tone: 'neutral',
                title: 'New online booking',
                description: 'Léa Martin · Thursday 09:30',
              })
            }
          >
            Neutral
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast.show({
                tone: 'info',
                title: 'Dr. Haddad is joining',
                description: 'Your video visit starts in a moment.',
              })
            }
          >
            Info
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast.show({
                tone: 'error',
                title: 'This slot was just taken',
                description: 'We refreshed the available times.',
                action: {
                  label: 'See new times',
                  onClick: () => toast.show({ title: 'Times refreshed' }),
                },
              })
            }
          >
            Error with action
          </Button>
        </div>
      </Specimen>

      <Specimen
        id="banner"
        title="Banner"
        description="Persistent messages inside a page. Icon + title + text for every tone."
        a11y={[
          'Static banners are plain content. Pass `live` for banners that appear after an action (alert for errors, status otherwise).',
        ]}
      >
        <div className="flex flex-col gap-3">
          <Banner tone="info" title="Video visits">
            Your practitioner will send a link 10 minutes before.
          </Banner>
          <Banner tone="success" title="Settings saved">
            Patients can now book Sports certificate visits online.
          </Banner>
          <Banner tone="warning" title="Cancelling within 24 h">
            The practice may not be able to offer this slot to someone else.
          </Banner>
          <Banner
            tone="error"
            title="We couldn’t load your appointments"
            action={
              <Button size="sm" variant="secondary" iconLeft={RefreshCw}>
                Retry
              </Button>
            }
          >
            Check your connection and try again.
          </Banner>
          {showBanner ? (
            <Banner tone="info" onDismiss={() => setShowBanner(false)}>
              Tip: open both apps in two tabs to see changes sync.
            </Banner>
          ) : (
            <Button variant="ghost" size="sm" className="w-fit" onClick={() => setShowBanner(true)}>
              Show dismissed banner
            </Button>
          )}
        </div>
      </Specimen>
    </>
  );
}

function OverlaySpecimen() {
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  return (
    <Specimen
      id="overlays"
      title="Modal, BottomSheet and Drawer"
      description="Modal and Drawer for desktop, BottomSheet for mobile. All three share one focus-trapped base."
      a11y={[
        'role=dialog, aria-modal, labelled by the title.',
        'Focus moves inside on open and is trapped; Esc or Close returns focus to the button that opened it.',
        'Background scroll is locked. Clicking the scrim also closes.',
        'BottomSheet renders inside the phone frame on /app.',
      ]}
    >
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => setModal(true)}>
          Open modal
        </Button>
        <Button variant="secondary" onClick={() => setConfirm(true)}>
          Open destructive modal
        </Button>
        <Button variant="secondary" onClick={() => setSheet(true)}>
          Open bottom sheet
        </Button>
        <Button variant="secondary" onClick={() => setDrawer(true)}>
          Open drawer
        </Button>
      </div>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Block time"
        description="Patients won’t be able to book during this time."
        initialFocus={nameRef}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setModal(false);
                toast.show({ tone: 'success', title: 'Time blocked' });
              }}
            >
              Block time
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <TextField ref={nameRef} label="Reason" placeholder="Team meeting" />
          <TextArea label="Note for the team" hint="Optional" rows={3} />
        </div>
      </Modal>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Cancel this appointment?"
        description="Léa Martin will be notified and the slot will open for online booking."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              Keep appointment
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setConfirm(false);
                toast.show({ tone: 'neutral', title: 'Appointment cancelled' });
              }}
            >
              Cancel appointment
            </Button>
          </>
        }
      />

      <BottomSheet
        open={sheet}
        onClose={() => setSheet(false)}
        title="Why are you cancelling?"
        description="This helps the practice plan. It’s optional."
        footer={
          <Button
            variant="destructive"
            size="lg"
            fullWidth
            onClick={() => {
              setSheet(false);
              toast.show({ tone: 'neutral', title: 'Appointment cancelled' });
            }}
          >
            Cancel appointment
          </Button>
        }
      >
        <RadioGroup
          label="Reason"
          hideLabel
          value={reason}
          onChange={setReason}
          density="comfortable"
          options={[
            { value: 'better', label: 'I feel better' },
            { value: 'conflict', label: 'I have a conflict' },
            { value: 'other-doctor', label: 'I’m seeing another practitioner' },
            { value: 'other', label: 'Other reason' },
          ]}
        />
      </BottomSheet>

      <Drawer
        open={drawer}
        onClose={() => setDrawer(false)}
        title="Léa Martin"
        description="Thursday at 09:30 · Consultation · 20 min"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawer(false)}>
              Close
            </Button>
            <Button
              onClick={() => {
                setDrawer(false);
                toast.show({ tone: 'success', title: 'Marked as arrived' });
              }}
            >
              Mark as arrived
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap gap-2">
            <StatusBadge status="booked" />
            <Badge tone="primary" icon={Globe}>
              Booked online
            </Badge>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body-sm">
            <dt className="text-text-secondary">Patient</dt>
            <dd>Léa Martin, 34</dd>
            <dt className="text-text-secondary">Phone</dt>
            <dd className="tabular-nums">06 12 48 73 90</dd>
            <dt className="text-text-secondary">Place</dt>
            <dd className="flex items-center gap-1">
              <MapPin aria-hidden="true" className="size-4 text-text-secondary" />
              Room 2
            </dd>
          </dl>
          <TextArea label="Internal note" rows={3} />
        </div>
      </Drawer>
    </Specimen>
  );
}

/* ------------------------------------------------------------------ */

function TabsSpecimen() {
  return (
    <Specimen
      id="tabs"
      title="Tabs"
      a11y={[
        'WAI-ARIA tabs: ←/→ move and activate, Home/End jump. Only the selected tab is in the Tab order.',
        'Selected = color + underline.',
      ]}
    >
      <Tabs
        label="Patient file sections"
        tabs={[
          {
            id: 'overview',
            label: 'Overview',
            content: (
              <p className="text-body-sm text-text-secondary">Identity, contact and alerts.</p>
            ),
          },
          {
            id: 'history',
            label: 'Appointments',
            content: (
              <p className="text-body-sm text-text-secondary">12 past visits, 1 upcoming.</p>
            ),
          },
          {
            id: 'documents',
            label: 'Documents',
            badge: <CountBadge count={2} label="2 new documents" />,
            content: <p className="text-body-sm text-text-secondary">2 new lab results.</p>,
          },
          {
            id: 'notes',
            label: 'Notes',
            content: <p className="text-body-sm text-text-secondary">No notes yet.</p>,
          },
          { id: 'billing', label: 'Billing', disabled: true, content: null },
        ]}
      />
    </Specimen>
  );
}

const PAGE_SIZE = 5;

function TableSpecimen() {
  const toast = useToast();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [bigPage, setBigPage] = useState(6);

  const columns = useMemo<Column<SamplePatient>[]>(
    () => [
      {
        key: 'name',
        header: 'Name',
        rowHeader: true,
        sortValue: (p) => p.name,
        cell: (p) => (
          <span className="inline-flex items-center gap-3">
            <Avatar name={p.name} color={p.color} size="sm" />
            {p.name}
          </span>
        ),
      },
      { key: 'age', header: 'Age', align: 'end', sortValue: (p) => p.age, cell: (p) => p.age },
      {
        key: 'phone',
        header: 'Phone',
        cell: (p) => <span className="whitespace-nowrap tabular-nums">{p.phone}</span>,
      },
      {
        key: 'last',
        header: 'Last visit',
        sortValue: (p) => p.lastVisitSort,
        cell: (p) => <time className="tabular-nums">{p.lastVisit}</time>,
      },
      { key: 'status', header: 'Status', cell: (p) => <StatusBadge status={p.status} /> },
    ],
    [],
  );

  const pageRows = samplePatients.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <Specimen
      id="table"
      title="Table and Pagination"
      description="Sortable headers, sticky header, row selection, row click opens a detail."
      a11y={[
        'Real <table> with caption, column headers and a row header per row.',
        'Sort buttons inside headers; aria-sort on the column; sort changes are announced.',
        'Row click is a pointer shortcut; keyboard users use the name button.',
        'Pagination is a nav landmark; current page has aria-current=page.',
      ]}
    >
      <Table
        caption="Patients"
        columns={columns}
        rows={pageRows}
        getRowId={(p) => p.id}
        rowLabel={(p) => p.name}
        selectable
        selectedIds={selected}
        onSelectionChange={setSelected}
        onRowClick={(p) =>
          toast.show({
            title: `Opening ${p.name}`,
            description: 'The patient file arrives in a later phase.',
          })
        }
        defaultSort={{ key: 'name', direction: 'ascending' }}
      />
      <Pagination
        page={page}
        pageCount={Math.ceil(samplePatients.length / PAGE_SIZE)}
        onPageChange={setPage}
        totalItems={samplePatients.length}
        pageSize={PAGE_SIZE}
        itemLabel="patients"
      />
      <div className="flex flex-col gap-2">
        <SubHeading>Sticky header (scroll inside)</SubHeading>
        <Table
          caption="All patients"
          captionHidden
          columns={columns}
          rows={samplePatients}
          getRowId={(p) => p.id}
          maxHeightClassName="max-h-72"
        />
      </div>
      <div className="flex flex-col gap-2">
        <SubHeading>Long pagination</SubHeading>
        <Pagination
          page={bigPage}
          pageCount={12}
          onPageChange={setBigPage}
          label="Pagination, many pages"
        />
      </div>
      <div className="flex flex-col gap-2">
        <SubHeading>Empty</SubHeading>
        <Table
          caption="Search results"
          captionHidden
          columns={columns}
          rows={[]}
          getRowId={(p) => p.id}
          empty="No patients match “Zola”."
        />
      </div>
    </Specimen>
  );
}

/* ------------------------------------------------------------------ */

const steps = [
  'Who is it for?',
  'Have you consulted before?',
  'Visit type',
  'Choose a slot',
  'Review and confirm',
];

function BookingSpecimen() {
  const [step, setStep] = useState(1);
  const day = addDays(startOfDay(new Date()), 2);
  const times = [
    [9, 0],
    [9, 30],
    [10, 0],
    [10, 30],
    [11, 0],
    [14, 15],
    [14, 45],
    [16, 0],
  ].map(([h, m]) => setMinutes(setHours(day, h!), m!));
  const [slot, setSlot] = useState<Date | null>(null);
  const takenIndex = new Set([2, 5]);

  return (
    <>
      <Specimen
        id="stepper"
        title="Stepper"
        description="Booking progress. Back keeps previous choices."
        a11y={[
          'nav + ordered list; the current step has aria-current=step and each step says completed / current.',
        ]}
      >
        <div className="flex max-w-md flex-col gap-4">
          <Stepper steps={steps} current={step} />
          <div className="flex gap-3">
            <Button variant="secondary" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
            <Button disabled={step === steps.length - 1} onClick={() => setStep((s) => s + 1)}>
              Continue
            </Button>
          </div>
        </div>
      </Specimen>

      <Specimen
        id="time-slot"
        title="TimeSlotButton"
        description={`Shows “09:30”; read as a full sentence. Example day: ${formatDayLong(day)}.`}
        a11y={[
          'Accessible name: “Tuesday 14 January, 9:30, available”.',
          'Selected uses aria-pressed and a check icon. Taken slots are struck through and stay focusable with aria-disabled.',
        ]}
      >
        <States>
          <State label="Available">
            <TimeSlotButton date={times[0]!} />
          </State>
          <State label="Hover">
            <TimeSlotButton date={times[0]!} data-force="hover" />
          </State>
          <State label="Focus">
            <TimeSlotButton date={times[0]!} data-force="focus" />
          </State>
          <State label="Selected">
            <TimeSlotButton date={times[1]!} selected />
          </State>
          <State label="Unavailable">
            <TimeSlotButton date={times[2]!} unavailable />
          </State>
        </States>
        <div className="flex flex-col gap-2">
          <SubHeading>Try it</SubHeading>
          <ul
            className="grid max-w-md grid-cols-3 gap-2 sm:grid-cols-4"
            aria-label={`Times on ${formatDayLong(day)}`}
          >
            {times.map((t, i) => (
              <li key={t.toISOString()}>
                <TimeSlotButton
                  date={t}
                  className="w-full"
                  unavailable={takenIndex.has(i)}
                  selected={slot?.getTime() === t.getTime()}
                  onSelect={setSlot}
                />
              </li>
            ))}
          </ul>
        </div>
      </Specimen>
    </>
  );
}

function PhoneFrameSpecimen() {
  return (
    <Specimen
      id="phone-frame"
      title="PhoneFrame"
      description="Wraps the patient app. From 768px wide it shows a 390×844 device on surface-subtle; below 768px the app fills the screen and respects safe areas. Shown here at 60%."
      a11y={[
        'The status bar is decorative (aria-hidden). Sheets and dialogs render inside the frame.',
      ]}
    >
      <div className="flex flex-wrap items-start gap-6">
        <div className="h-[calc(var(--spacing-phone-h)*0.6+2.5rem)] w-[calc(var(--spacing-phone-w)*0.6)] shrink-0 overflow-hidden">
          <div
            className="w-phone-w origin-top-left scale-[0.6]"
            aria-hidden="true"
            ref={(el) => el?.setAttribute('inert', '')}
          >
            <PhoneFrame mode="framed">
              <div className="flex flex-col gap-6 px-screen py-6">
                <p className="text-display font-semibold">Good morning, Léa</p>
                <Card variant="accent">
                  <p className="text-caption font-medium uppercase tracking-wide text-accent-text">
                    Next appointment
                  </p>
                  <p className="mt-1 text-h3 font-semibold">Dr. Camille Laurent</p>
                  <p className="text-body text-accent-text">Thursday at 09:30</p>
                </Card>
                <Button size="lg" fullWidth tabIndex={-1}>
                  Book an appointment
                </Button>
                <ul className="flex flex-col">
                  {['Messages', 'Documents'].map((t) => (
                    <li key={t} className="flex items-center gap-3 py-3">
                      <MessageCircle className="size-icon-md text-text-secondary" />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            </PhoneFrame>
          </div>
        </div>
        <div className="flex max-w-sm flex-col gap-3">
          <p className="text-body text-text-secondary">
            Open the patient app to see the real frame. Resize the window under 768px to see it go
            full screen.
          </p>
          <RouterLink
            to="/app"
            className="w-fit font-medium text-primary underline underline-offset-2"
          >
            Open /app
          </RouterLink>
        </div>
      </div>
    </Specimen>
  );
}

export function ComponentsDisplay() {
  return (
    <>
      <Section id="display" title="Display" description="Content containers and labels.">
        <ChipSpecimen />
        <BadgeSpecimen />
        <AvatarCardSpecimen />
        <ListItemSpecimen />
        <EmptySkeletonSpecimen />
      </Section>
      <Section
        id="feedback"
        title="Feedback and overlays"
        description="Toasts, banners, dialogs, sheets and drawers."
      >
        <FeedbackSpecimen />
        <OverlaySpecimen />
      </Section>
      <Section id="navigation" title="Navigation and data" description="Tabs, tables, pagination.">
        <TabsSpecimen />
        <TableSpecimen />
      </Section>
      <Section
        id="booking"
        title="Booking and mobile"
        description="Pieces of the patient booking flow and the phone frame."
      >
        <BookingSpecimen />
        <PhoneFrameSpecimen />
      </Section>
    </>
  );
}
