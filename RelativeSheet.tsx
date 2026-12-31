import { useRef, useState, type FormEvent } from 'react';
import { now } from '@/shared/data/clock';
import { useDb } from '@/shared/data/store';
import type { Patient, Relation } from '@/shared/data/types';
import { BottomSheet, Button, Select, TextField } from '@/shared/ui';
import { patientCopy as copy } from '../copy';
import { parseBirthDate, toDisplayDate } from '../lib/dates';

interface RelativeSheetProps {
  open: boolean;
  onClose: () => void;
  /** Called with the new (or edited) patient once saved. */
  onSaved: (patient: Patient) => void;
  defaultLastName?: string;
  /** Edit this relative instead of adding one. Give the sheet a `key` so it refills. */
  relative?: { patient: Patient; relation: Relation };
}

type Field = 'firstName' | 'lastName' | 'birthDate';
type Errors = Partial<Record<Field, string>>;

/**
 * Add or edit a relative (SDD §6.1: booking step 1, Account → Relatives).
 * Adding creates a Patient linked to the account. Errors appear under each
 * field and focus moves to the first one (SDD §5.6).
 */
export function RelativeSheet({
  open,
  onClose,
  onSaved,
  defaultLastName = '',
  relative,
}: RelativeSheetProps) {
  const addRelative = useDb((s) => s.addRelative);
  const updatePatient = useDb((s) => s.updatePatient);
  const updateRelation = useDb((s) => s.updateRelation);
  const editing = relative?.patient;
  const [firstName, setFirstName] = useState(editing?.firstName ?? '');
  const [lastName, setLastName] = useState(editing?.lastName ?? defaultLastName);
  const [birthDate, setBirthDate] = useState(editing ? toDisplayDate(editing.birthDate) : '');
  const [sex, setSex] = useState<Patient['sex']>(editing?.sex ?? 'F');
  const [relation, setRelation] = useState<Relation>(relative?.relation ?? 'Child');
  const [errors, setErrors] = useState<Errors>({});
  const firstNameRef = useRef<HTMLInputElement>(null);
  const lastNameRef = useRef<HTMLInputElement>(null);
  const birthDateRef = useRef<HTMLInputElement>(null);
  const r = copy.relative;

  const reset = () => {
    setFirstName('');
    setLastName(defaultLastName);
    setBirthDate('');
    setSex('F');
    setRelation('Child');
    setErrors({});
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (!firstName.trim()) next.firstName = r.required(r.firstName);
    if (!lastName.trim()) next.lastName = r.required(r.lastName);
    const iso = parseBirthDate(birthDate);
    if (!birthDate.trim()) next.birthDate = r.required(r.birthDate);
    else if (!iso) next.birthDate = r.invalidDate;
    else if (new Date(iso) > now()) next.birthDate = r.futureDate;
    setErrors(next);
    // Focus the first invalid field, in visual order.
    const fields: [Field, typeof firstNameRef][] = [
      ['firstName', firstNameRef],
      ['lastName', lastNameRef],
      ['birthDate', birthDateRef],
    ];
    const invalid = fields.find(([f]) => next[f]);
    if (invalid) {
      invalid[1].current?.focus();
      return;
    }
    const details = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      birthDate: iso!,
      sex,
    };
    if (editing) {
      const result = updatePatient(editing.id, details);
      updateRelation(editing.id, relation);
      if (result.ok) onSaved(result.value);
      onClose();
      return;
    }
    const patient = addRelative({ ...details, carteVitale: false }, relation);
    reset();
    onSaved(patient);
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={editing ? r.editTitle : r.title}
      description={editing ? r.editDescription : r.description}
      initialFocus={firstNameRef}
      footer={
        <Button type="submit" form="relative-form" size="lg" fullWidth>
          {editing ? r.saveChanges : r.save}
        </Button>
      }
    >
      <form id="relative-form" noValidate onSubmit={submit} className="flex flex-col gap-4">
        <TextField
          ref={firstNameRef}
          label={r.firstName}
          value={firstName}
          autoComplete="off"
          required
          error={errors.firstName}
          onChange={(e) => setFirstName(e.target.value)}
        />
        <TextField
          ref={lastNameRef}
          label={r.lastName}
          value={lastName}
          autoComplete="off"
          required
          error={errors.lastName}
          onChange={(e) => setLastName(e.target.value)}
        />
        <TextField
          ref={birthDateRef}
          label={r.birthDate}
          hint={r.birthDateHint}
          value={birthDate}
          inputMode="numeric"
          autoComplete="off"
          required
          error={errors.birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
        />
        <Select
          label={r.sex}
          value={sex}
          onChange={(e) => setSex(e.target.value as Patient['sex'])}
          options={[
            { value: 'F', label: r.sexes.F },
            { value: 'M', label: r.sexes.M },
            { value: 'X', label: r.sexes.X },
          ]}
        />
        <Select
          label={r.relation}
          value={relation}
          onChange={(e) => setRelation(e.target.value as Relation)}
          options={(Object.keys(r.relations) as Relation[]).map((k) => ({
            value: k,
            label: r.relations[k],
          }))}
        />
      </form>
    </BottomSheet>
  );
}
