"use client";
import { Button, Dialog } from "@/components/ui";

/**
 * Sample data and a seller's own rows must never mix. Before the first own file in the sample
 * workspace, ask to clear the sample data.
 */
export function StartOwnDataDialog({
  open,
  onClose,
  onConfirm,
  confirmLabel = "Clear sample data",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Start with your own data?"
      description="This clears the sample data: its sales, sample consignors and payouts. Your own file then starts a clean workspace."
      actions={
        <>
          <Button onClick={onClose}>Keep sample data</Button>
          <Button variant="destructive" data-testid="confirm-own-data" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}
