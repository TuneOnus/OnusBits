"use client";
import { useEffect, useRef } from "react";

type Props = {
  open: boolean; title: string; message: React.ReactNode; confirmLabel: string;
  danger?: boolean; busy?: boolean; onConfirm: () => void; onCancel: () => void;
};

/** The browser's own dialog: it keeps the focus inside, and Escape cancels. From Central Admin. */
export function ConfirmDialog({ open, title, message, confirmLabel, danger, busy, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d?.open) d?.showModal();
    if (!open && d?.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="dialog" aria-label={title} onCancel={(e) => { e.preventDefault(); if (!busy) onCancel(); }}>
      {open && (
        <>
          <h2>{title}</h2>
          <div className="muted">{message}</div>
          <div className="row end">
            <button type="button" className="button" onClick={onCancel} disabled={busy}>Cancel</button>
            <button type="button" className={`button ${danger ? "danger" : "main"}`} onClick={onConfirm} disabled={busy}>{busy ? "Please wait…" : confirmLabel}</button>
          </div>
        </>
      )}
    </dialog>
  );
}
