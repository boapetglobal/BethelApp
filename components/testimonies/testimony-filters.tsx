"use client";

import Link from "next/link";
import { useState } from "react";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function TestimonyFilters({
  years,
  year,
  month,
}: {
  years: number[];
  year?: number;
  month?: number;
}) {
  const [selectedYear, setSelectedYear] = useState(year ? String(year) : "");
  const [selectedMonth, setSelectedMonth] = useState(month ? String(month) : "");

  return (
    <form action="/testimonies" method="get" className="flex flex-wrap items-center gap-2">
      <label htmlFor="testimony-year" className="sr-only">
        Year
      </label>
      <select
        id="testimony-year"
        name="year"
        value={selectedYear}
        onChange={(event) => {
          setSelectedYear(event.target.value);
          if (!event.target.value) setSelectedMonth("");
        }}
        className="min-h-9 rounded-[var(--radius-md)] border border-border-strong bg-surface px-2 text-xs text-text"
      >
        <option value="">All years</option>
        {years.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>

      <label htmlFor="testimony-month" className="sr-only">
        Month
      </label>
      <select
        id="testimony-month"
        name="month"
        value={selectedMonth}
        disabled={!selectedYear}
        onChange={(event) => setSelectedMonth(event.target.value)}
        className="min-h-9 rounded-[var(--radius-md)] border border-border-strong bg-surface px-2 text-xs text-text disabled:opacity-50"
      >
        <option value="">All months</option>
        {MONTHS.map((name, index) => (
          <option key={name} value={index + 1}>
            {name}
          </option>
        ))}
      </select>

      <button
        type="submit"
        className="min-h-9 rounded-[var(--radius-md)] bg-royal px-3 text-xs font-medium text-white hover:bg-royal-ink"
      >
        Filter
      </button>

      {year || month ? (
        <Link href="/testimonies" className="text-xs text-text-2 underline underline-offset-2">
          Clear
        </Link>
      ) : null}
    </form>
  );
}
