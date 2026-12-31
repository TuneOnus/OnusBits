"use client";
export function Progress({ done, of }: { done: number; of: number }) {
  return (
    <div className="progress">
      <progress value={done} max={Math.max(of, 1)} aria-label="Lessons done" />
      <span>{done} of {of} lessons done</span>
    </div>
  );
}
