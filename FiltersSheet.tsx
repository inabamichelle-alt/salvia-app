import { useMemo, useState } from 'react';
import { MapPin, Video } from 'lucide-react';
import { now } from '@/shared/data/clock';
import type { Sector } from '@/shared/data/types';
import {
  BottomSheet,
  Button,
  Checkbox,
  FilterChip,
  RadioGroup,
  SegmentedControl,
  Switch,
} from '@/shared/ui';
import { patientCopy as copy } from '../copy';
import {
  emptyFilters,
  searchPractitioners,
  SECTORS,
  type Availability,
  type ModeFilter,
  type SearchCriteria,
} from '../lib/search';
import { useSearchSource } from '../lib/useSearchSource';

interface FiltersSheetProps {
  open: boolean;
  onClose: () => void;
  criteria: SearchCriteria;
  languages: string[];
  onApply: (next: SearchCriteria) => void;
}

/** Search filters (SDD §6.1): availability, visit type, languages, new patients, sector. */
export function FiltersSheet({ open, onClose, criteria, languages, onApply }: FiltersSheetProps) {
  const [draft, setDraft] = useState<SearchCriteria>(criteria);
  const [wasOpen, setWasOpen] = useState(open);
  // Each opening starts from the applied filters (state adjusted during render, no effect).
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(criteria);
  }
  const set = (patch: Partial<SearchCriteria>) => setDraft((d) => ({ ...d, ...patch }));

  const source = useSearchSource();

  // Live result count for the Apply button.
  const count = useMemo(
    () => (open ? searchPractitioners(source, draft, now()).total : 0),
    [open, draft, source],
  );

  const toggle = <T,>(list: T[], item: T) =>
    list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

  const a = copy.filters.availabilityOptions;
  const m = copy.filters.visitTypeOptions;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={copy.filters.title}
      footer={
        <div className="flex gap-3">
          <Button
            variant="secondary"
            size="lg"
            onClick={() => setDraft((d) => ({ ...d, ...emptyFilters }))}
          >
            {copy.filters.reset}
          </Button>
          <Button
            size="lg"
            className="flex-1"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
          >
            {copy.filters.apply(count)}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        <RadioGroup
          label={copy.filters.availability}
          value={draft.availability}
          onChange={(v) => set({ availability: v as Availability })}
          options={[
            { value: 'any', label: a.any },
            { value: 'today', label: a.today },
            { value: 'next3', label: a.next3 },
            { value: 'week', label: a.week },
          ]}
        />

        <SegmentedControl<ModeFilter>
          label={copy.filters.visitType}
          showLabel
          fullWidth
          value={draft.mode}
          onChange={(mode) => set({ mode })}
          options={[
            { value: 'any', label: m.any },
            { value: 'in_person', label: m.in_person, icon: MapPin },
            { value: 'video', label: m.video, icon: Video },
          ]}
        />

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-body font-medium text-text">{copy.filters.languages}</legend>
          <div className="flex flex-wrap gap-2">
            {languages.map((lang) => (
              <FilterChip
                key={lang}
                selected={draft.languages.includes(lang)}
                onSelectedChange={() => set({ languages: toggle(draft.languages, lang) })}
              >
                {lang}
              </FilterChip>
            ))}
          </div>
        </fieldset>

        <Switch
          label={copy.filters.newPatients}
          checked={draft.newPatients}
          onChange={(e) => set({ newPatients: e.target.checked })}
        />

        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 text-body font-medium text-text">{copy.filters.sector}</legend>
          <p className="mb-2 text-body-sm text-text-secondary">{copy.filters.sectorHint}</p>
          {SECTORS.map((sector: Sector) => (
            <Checkbox
              key={sector}
              label={sector}
              checked={draft.sectors.includes(sector)}
              onChange={() => set({ sectors: toggle(draft.sectors, sector) })}
            />
          ))}
        </fieldset>
      </div>
    </BottomSheet>
  );
}
