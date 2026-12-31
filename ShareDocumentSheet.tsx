import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { mockRequest } from '@/shared/data/request';
import { useDb } from '@/shared/data/store';
import type { HealthDocument } from '@/shared/data/types';
import { Banner, BottomSheet, Button, RadioGroup, Select, TextArea, useToast } from '@/shared/ui';
import { patientCopy as copy } from '../copy';
import { accountPractices } from '../lib/documents';
import { recipientOptions } from '../lib/messages';

/**
 * "Send to a practice": a new message with the document attached, to one person
 * there (required): one of the person's practitioners, or the front desk.
 */
export function ShareDocumentSheet({
  document: d,
  open,
  onClose,
}: {
  document: HealthDocument;
  open: boolean;
  onClose: () => void;
}) {
  const c = copy.documents;
  const navigate = useNavigate();
  const { show } = useToast();
  const account = useDb((s) => s.account);
  const appointments = useDb((s) => s.appointments);
  const practitioners = useDb((s) => s.practitioners);
  const practices = useDb((s) => s.practices);
  const threads = useDb((s) => s.threads);
  const sendMessage = useDb((s) => s.sendMessage);
  const options = useMemo(
    () => accountPractices({ account, appointments, practitioners, practices, threads }),
    [account, appointments, practitioners, practices, threads],
  );
  const [practiceId, setPracticeId] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const chosen = practiceId || options[0]?.id || '';
  const recipients = useMemo(
    () => recipientOptions({ appointments, practitioners }, chosen, d.patientId),
    [appointments, practitioners, chosen, d.patientId],
  );
  // A document from a practitioner goes back to them by default.
  const [picked, setPicked] = useState<string | null>(d.practitionerId ?? null);
  const recipient = recipients.some((r) => r.value === picked) ? picked : null;
  const [recipientError, setRecipientError] = useState<string | null>(null);

  const send = async () => {
    const practice = options.find((p) => p.id === chosen);
    if (!practice) return;
    if (!recipient) {
      setRecipientError(copy.messages.recipientRequired);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await mockRequest(() =>
        sendMessage(
          {
            practiceId: practice.id,
            patientId: d.patientId,
            participantId: recipient,
            subject: d.title,
            body: body.trim() || copy.messages.sharedDocument(d.title),
            attachmentDocId: d.id,
          },
          'patient',
        ),
      );
      if (!result.ok) {
        setError(result.message);
        return;
      }
      const threadId = result.value.thread.id;
      setBody('');
      onClose();
      show({
        title: c.shared(practice.name),
        tone: 'success',
        action: { label: copy.notices.view, onClick: () => navigate(`/app/messages/${threadId}`) },
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={c.shareTitle}
      description={c.shareDescription}
      footer={
        <Button size="lg" fullWidth loading={busy} disabled={!options.length} onClick={send}>
          {c.shareSend}
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        {error && (
          <Banner tone="error" title={copy.messages.sendErrorTitle} live>
            {error}
          </Banner>
        )}
        {options.length ? (
          <>
            <Select
              label={copy.messages.practice}
              value={chosen}
              onChange={(e) => setPracticeId(e.target.value)}
              options={options.map((p) => ({ value: p.id, label: p.name }))}
            />
            <RadioGroup
              label={copy.messages.recipient}
              hint={copy.messages.recipientHint}
              required
              options={recipients}
              value={recipient}
              error={recipientError}
              onChange={(v) => {
                setPicked(v);
                setRecipientError(null);
              }}
            />
            <TextArea
              label={copy.messages.body}
              hint={copy.messages.bodyHint}
              value={body}
              maxLength={1000}
              placeholder={copy.messages.sharedDocument(d.title)}
              onChange={(e) => setBody(e.target.value)}
            />
          </>
        ) : (
          <p className="text-body text-text-secondary">{copy.messages.noPractices}</p>
        )}
      </div>
    </BottomSheet>
  );
}
