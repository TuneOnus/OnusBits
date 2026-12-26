import Link from "next/link";
import { Fragment } from "react";

/** Text with links to pages of the app, written as [words](/path). Anything else stays text. */
export function Linked({ text }: { text: string }) {
  return text.split(/(\[[^\]]+\]\(\/(?!\/)[a-z0-9/#-]*\))/g).map((part, i) => {
    const link = i % 2 ? /^\[(.+)\]\((.+)\)$/.exec(part) : null;
    return link ? <Link key={i} href={link[2]}>{link[1]}</Link> : <Fragment key={i}>{part}</Fragment>;
  });
}
