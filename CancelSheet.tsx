import { useState } from 'react';
import { now } from '@/shared/data/clock';
import { mockRequest } from '@/shared/data/request';
import { useDb } from '@/shared/data/store';
import type { Appointment } from '@/shared/data/types';
import { Banner, BottomSheet, Button, RadioGroup } from '@/shared/ui';
import { patientCopy as copy } from '../copy';
import { isWithin24h } from '../lib/appointments';

type Reason = keyof typeof copy.cancelSheet.reasons;

interface CancelSheetProps {
  appointment: Appointment;
  open: boolean;
  onClose: () => void;
  onCancelled: () => void;
}

/** Cancel (SDD §7.2): reason radio + destructive confirm; a gentle notice inside 24 h. */
export function CancelSheet({ appointment, open, onClose, onCancelled }: CancelSheetProps) {
  const c = copy.cancelSheet;
  const cancelAppointment = useDb((s) => s.cancelAppointment);
  const [reason, setReason] = useState<Reason | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setReason(null);
    setError(null);
    setRequestError(null);
    onClose();
  };

  const confirm = async () => {
    if (!reason) {
      setError(c.reasonRequired);
      document.querySelector<HTMLInputElement>('#cancel-reasons input')?.focus();
      return;
    }
    setBusy(true);
    setRequestError(null);
    try {
      const result = await mockRequest(() =>
        cancelAppointment(appointment.id, 'patient', c.reasons[reason]),
      );
      if (!result.ok) {
        setRequestError(result.message);
        return;
      }
      setReason(null);
      onCancelled();
    } catch (e) {
      setRequestError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title={c.title}
      footer={
        <div className="flex flex-col gap-2">
          <Button variant="destructive" size="lg" fullWidth loading={busy} onClick={confirm}>
            {c.confirm}
          </Button>
          <Button variant="ghost" size="lg" fullWidth onClick={close}>
            {c.keep}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {isWithin24h(appointment, now()) && <Banner tone="warning">{c.within24}</Banner>}
        {requestError && (
          <Banner tone="error" title={c.errorTitle} live>
            {requestError}
          </Banner>
        )}
        <div id="cancel-reasons">
          <RadioGroup
            label={c.reason}
            options={(Object.keys(c.reasons) as Reason[]).map((value) => ({
              value,
              label: c.reasons[value],
            }))}
            value={reason}
            error={error ?? undefined}
            onChange={(value) => {
              setReason(value as Reason);
              setError(null);
            }}
          />
        </div>
      </div>
    </BottomSheet>
  );
}
