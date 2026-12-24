import Link from "next/link";
import { brand } from "@/config/brand";

export function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="top">
      <Link href="/" className="brand">
        {brand.name}
      </Link>
      {children}
    </header>
  );
}
