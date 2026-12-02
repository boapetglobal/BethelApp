import type { Metadata } from "next";

import Link from "next/link";

import { Notice } from "@/components/ui/notice";

export const metadata: Metadata = { title: "Give" };
export const dynamic = "force-dynamic";

const PRESETS = [2000, 5000, 10000, 25000];
const PURPOSES = [
  { value: "offering", label: "Offering" },
  { value: "tithe", label: "Tithe" },
  { value: "building", label: "Building fund" },
  { value: "missions", label: "Missions" },
  { value: "welfare", label: "Welfare" },
];
const ERRORS: Record<string, string> = {
  amount: "Enter an amount between ₦500 and ₦5,000,000.",
  provider: "The payment provider could not start the transaction. Please try again.",
  config: "Giving is not enabled yet. Payment keys are not configured.",
};

export default async function GivePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; amount?: string }>;
}) {
  const { error, amount } = await searchParams;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Link href="/" className="inline-flex items-center text-sm font-medium text-royal hover:underline">
        ? Back to BETHEL
      </Link>
      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Give</h1>
        <p className="mt-1 text-sm leading-relaxed text-text-2">
          Supporting the ministry keeps everything here free — devotional, Bible, sermons and
          courses. Nothing is locked behind a payment.
        </p>
      </header>

      {error ? (
        <Notice tone="danger" title="Giving could not start">
          <p>{ERRORS[error] ?? "Unknown error."}</p>
        </Notice>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <a
            key={preset}
            href={`/give?amount=${preset}`}
            className={`rounded-full border px-3 py-1 text-sm ${
              Number(amount) === preset
                ? "border-royal text-royal-ink"
                : "border-border-strong text-text-2 hover:text-text"
            }`}
          >
            ₦{preset.toLocaleString("en-NG")}
          </a>
        ))}
      </div>

      <form
        action="/give/checkout"
        method="post"
        className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-4"
      >
        <div>
          <label htmlFor="amount" className="block text-sm font-medium text-text">
            Amount (₦)
          </label>
          <input
            id="amount"
            name="amount"
            type="number"
            min={500}
            max={5000000}
            step={100}
            defaultValue={amount ?? 5000}
            required
            className="mt-1 min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 text-base text-text"
          />
          <p className="mt-1 text-xs text-text-2">Minimum ₦500.</p>
        </div>

        <div>
          <label htmlFor="purpose" className="block text-sm font-medium text-text">
            Purpose
          </label>
          <select
            id="purpose"
            name="purpose"
            className="mt-1 min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 text-sm text-text"
          >
            {PURPOSES.map((purpose) => (
              <option key={purpose.value} value={purpose.value}>
                {purpose.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-text">
              Name (optional)
            </label>
            <input
              id="name"
              name="name"
              autoComplete="name"
              className="mt-1 min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 text-sm text-text"
            />
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-text">
              Email for receipt (optional)
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              className="mt-1 min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 text-sm text-text"
            />
          </div>
        </div>

        <button
          type="submit"
          className="min-h-11 w-full rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
        >
          Continue to secure payment
        </button>
        <Link href="/" className="block text-center text-xs font-medium text-text-2 hover:text-text">
          Cancel and return home
        </Link>
        <p className="text-center text-xs text-text-2">
          You will be taken to Paystack. Card details never touch BETHEL.
        </p>
      </form>
    </div>
  );
}
