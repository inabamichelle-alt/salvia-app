import { useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { Drawer } from '@/shared/ui';
import { hubCopy } from './copy';
import { DemoToolsPanel } from './DemoToolsPanel';

const copy = hubCopy.demo;

/** Floating "Demo" button, bottom-left on the hub and in Salvia Pro (SDD §10.5). */
export function DemoControls({ defaultRecipient }: { defaultRecipient?: string } = {}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label={copy.buttonLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="fixed bottom-6 left-6 z-sticky inline-flex h-11 items-center gap-2 rounded-full border border-border-strong bg-surface px-4 text-body-sm font-semibold text-text shadow-2 ui-hover:bg-surface-subtle ui-active:bg-border"
      >
        <FlaskConical aria-hidden="true" className="size-icon-sm text-primary" />
        {copy.button}
      </button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={copy.title}
        description={copy.description}
      >
        <DemoToolsPanel defaultRecipient={defaultRecipient} />
      </Drawer>
    </>
  );
}
