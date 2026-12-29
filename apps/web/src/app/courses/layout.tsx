import { Header } from "@/shared/Header";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header current="courses" />
      <main className="page study">{children}</main>
    </>
  );
}
