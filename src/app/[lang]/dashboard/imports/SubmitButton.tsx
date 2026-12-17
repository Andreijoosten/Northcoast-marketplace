"use client";
import { useFormStatus } from "react-dom";

/** A submit button that shows a "working" label while its form is being sent. */
export function SubmitButton({ className, label, pendingLabel }: { className?: string; label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingLabel : label}
    </button>
  );
}
