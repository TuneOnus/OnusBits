"use client";
import { useEffect } from "react";

// At 0, 5, 10 and 20 seconds, and only while what it waits for is still on its way. Render answers the first call to a
// sleeping free server with 502, and starts it for a later one.
const code = (at: string) => `(function (at) {
  if (window.knocking) return;
  window.knocking = true;
  [0, 5, 10, 20].forEach(function (s, i, all) {
    setTimeout(function () {
      if (document.querySelector("[data-knock]")) new Image().src = at + "?" + i;
      if (i === all.length - 1) window.knocking = false;
    }, s * 1000);
  });
})(${JSON.stringify(at).replace(/</g, "\\u003c")})`;

/** Asks for `at` from the visitor's browser. The answer is not read, and nothing is sent with it. */
export function Knock({ at }: { at: string }) {
  // The script runs in a page that is still arriving, where React runs nothing yet. After a click on a link it is the
  // other way round. Whichever comes first does it.
  useEffect(() => {
    const s = document.createElement("script");
    s.textContent = code(at);
    document.head.append(s);
    s.remove();
  }, [at]);
  return <script data-knock="" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: code(at) }} />;
}
