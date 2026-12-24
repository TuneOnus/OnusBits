import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProblem, problems } from "@/features/coding";
import { Interview } from "./Interview";

type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => problems.map(({ id }) => ({ id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: getProblem((await params).id)?.title };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  if (!getProblem(id)) notFound();
  return <Interview id={id} />;
}
