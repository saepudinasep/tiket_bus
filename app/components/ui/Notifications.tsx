"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Toast from "./Toast";

type ToastType = "success" | "error" | "info";
type ConfirmOptions = { title?: string; confirmLabel?: string };
type NotificationContextValue = {
  notify: (message: string, type?: ToastType) => void;
  confirm: (message: string, options?: ConfirmOptions) => Promise<boolean>;
};
type PendingConfirmation = { message: string; options: ConfirmOptions };

const NotificationContext = createContext<NotificationContextValue | null>(null);

function ConfirmationDialog({ confirmation, onAnswer }: {
  confirmation: PendingConfirmation;
  onAnswer: (answer: boolean) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    cancelRef.current?.focus();
    return () => { if (dialog.open) dialog.close(); };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="confirmation-title"
      aria-describedby="confirmation-message"
      onCancel={event => { event.preventDefault(); onAnswer(false); }}
      style={{ width: "min(420px, calc(100% - 2rem))", margin: "auto", padding: "1.5rem", borderRadius: 18, border: "1px solid rgba(15,23,42,0.12)", background: "#ffffff", color: "#14223b", fontFamily: "'Plus Jakarta Sans', sans-serif", boxShadow: "0 20px 60px rgba(0,0,0,0.45)" }}
    >
      <h2 id="confirmation-title" style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.8rem" }}>{confirmation.options.title || "Konfirmasi"}</h2>
      <p id="confirmation-message" style={{ color: "#475569", fontSize: "0.9rem", lineHeight: 1.6, whiteSpace: "pre-line" }}>{confirmation.message}</p>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.7rem", marginTop: "1.5rem" }}>
        <button ref={cancelRef} type="button" onClick={() => onAnswer(false)} style={{ border: "1px solid rgba(15,23,42,0.15)", background: "rgba(15,23,42,0.06)", color: "#14223b", borderRadius: 10, padding: "0.65rem 1rem", font: "inherit", cursor: "pointer" }}>Batal</button>
        <button type="button" onClick={() => onAnswer(true)} style={{ border: 0, background: "#2563eb", color: "#fff", borderRadius: 10, padding: "0.65rem 1rem", font: "inherit", fontWeight: 700, cursor: "pointer" }}>{confirmation.options.confirmLabel || "Ya, lanjutkan"}</button>
      </div>
      <style>{`dialog::backdrop { background: rgba(2, 6, 23, 0.75); }`}</style>
    </dialog>
  );
}

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string; type: ToastType } | null>(null);
  const [confirmation, setConfirmation] = useState<PendingConfirmation | null>(null);
  const pending = useRef<((answer: boolean) => void) | null>(null);
  const toastId = useRef(0);
  const notify = useCallback((message: string, type: ToastType = "success") => setToast({ id: ++toastId.current, message, type }), []);
  const closeToast = useCallback(() => setToast(null), []);
  const confirm = useCallback((message: string, options: ConfirmOptions = {}) => {
    if (pending.current) return Promise.resolve(false);
    return new Promise<boolean>(resolve => {
      pending.current = resolve;
      setConfirmation({ message, options });
    });
  }, []);
  const answer = useCallback((value: boolean) => {
    const resolve = pending.current;
    pending.current = null;
    setConfirmation(null);
    resolve?.(value);
  }, []);

  useEffect(() => () => {
    pending.current?.(false);
    pending.current = null;
  }, []);

  return (
    <NotificationContext.Provider value={{ notify, confirm }}>
      {children}
      {toast && <Toast key={toast.id} message={toast.message} type={toast.type} onClose={closeToast} />}
      {confirmation && <ConfirmationDialog confirmation={confirmation} onAnswer={answer} />}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error("useNotifications requires NotificationsProvider");
  return context;
}
