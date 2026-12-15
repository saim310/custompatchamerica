import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Thank You | Custom Patch America",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ ref?: string | string[] }> };

export default async function ThankYouPage({ searchParams }: Props) {
  const { ref } = await searchParams;
  const reference = typeof ref === "string" &&
    /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(ref) ? ref : null;

  return (
    <div id="top" className="overflow-x-clip">
      <Header servicePage />
      <main className="bg-[#f5f9ff] px-5 py-14 sm:py-24">
        <section className="mx-auto max-w-xl rounded-3xl border border-[#dce8f6] bg-white px-6 py-10 text-center shadow-sm sm:p-12">
          <CircleCheck aria-hidden="true" className="mx-auto size-14 text-[#0963d6]" />
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-navy sm:text-5xl">
            Thank you!
          </h1>
          <p className="mt-4 text-lg leading-7 text-[#405875]">
            We received your request. Our team will review the details and follow up by email.
          </p>
          {reference && (
            <div className="mt-7 rounded-xl bg-[#f1f7ff] p-4">
              <p className="text-sm font-semibold">Save this reference for follow-up</p>
              <code className="mt-2 block break-all text-sm text-[#143d69]">{reference}</code>
            </div>
          )}
          <Link href="/" className="mt-8 inline-block rounded-lg bg-brand-red px-7 py-3 text-base font-bold text-white hover:bg-[#c91a25]">
            Back to home
          </Link>
        </section>
      </main>
      <Footer servicePage />
    </div>
  );
}
