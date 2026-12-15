"use client";

/** A submit button that asks "are you sure?" first. */
export function ConfirmButton({ label, question, className }: { label: string; question: string; className?: string }) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!window.confirm(question)) e.preventDefault();
      }}
    >
      {label}
    </button>
  );
}
