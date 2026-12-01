
"use client";

import { useState } from "react";

export type FAQItem = {
  id: string;
  question: string;
  answer: string;
};

export default function FAQAccordion({
  faqs,
}: {
  faqs: FAQItem[];
}) {
  const [openItems, setOpenItems] = useState<string[]>([]);

  const toggleItem = (id: string) => {
    setOpenItems((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  };

  if (faqs.length === 0) {
    return (
      <div className="border-y border-slate-200 py-7 text-sm">
        <p className="font-semibold text-slate-700">
          Henüz yayımlanmış bir soru bulunmuyor.
        </p>
        <p className="mt-2 text-sm text-slate-500">
          Sorular eklendiğinde burada görüntülenecektir.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {faqs.map((faq, index) => {
        const isOpen = openItems.includes(faq.id);

        return (
          <article
            key={faq.id}
            className={`overflow-hidden rounded-xl border bg-white transition-shadow ${isOpen ? "border-blue-200 shadow-md" : "border-slate-200 shadow-sm"}`}
          >
            <button
              type="button"
              onClick={() => toggleItem(faq.id)}
              aria-expanded={isOpen}
              aria-controls={`faq-answer-${faq.id}`}
              className="flex min-h-16 w-full items-center gap-4 px-4 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e70b8] sm:px-5"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold tabular-nums text-[#1e70b8]">
                {String(index + 1).padStart(2, "0")}
              </span>

              <span className={`min-w-0 flex-1 text-sm leading-6 sm:text-base ${isOpen ? "font-semibold text-[#0a3a82]" : "font-medium text-slate-800"}`}>
                {faq.question}
              </span>

              <span
                aria-hidden="true"
                className={`flex h-8 w-8 shrink-0 items-center justify-center text-slate-500 transition-transform duration-200 ${isOpen ? "rotate-180 text-[#0a3a82]" : ""}`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-5 w-5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </span>
            </button>

            <div
              id={`faq-answer-${faq.id}`}
              hidden={!isOpen}
              className="border-t border-slate-100"
            >
              <div className="px-4 pb-5 pt-4 sm:px-5 sm:pb-6">
                <p className="max-w-3xl whitespace-pre-wrap text-sm leading-7 text-slate-600">
                  {faq.answer}
                </p>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
