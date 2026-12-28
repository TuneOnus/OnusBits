import { Header } from "@/shared/Header";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header current="learn" />
      <main className="page study">{children}</main>
    </>
  );
}
