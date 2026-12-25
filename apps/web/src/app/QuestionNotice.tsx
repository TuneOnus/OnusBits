"use client";

export function QuestionNotice() {
  return (
    <div className="notice" role="status">
      <p>Exercises are temporarily unavailable. The server may take a minute to start.</p>
      <button className="quiet" onClick={() => window.location.reload()}>Retry loading exercises</button>
    </div>
  );
}
