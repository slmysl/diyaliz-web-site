import type { ContactSubmission } from "@/lib/contact-form";

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

export function buildContactEmailHtml(data: ContactSubmission) {
  const rows = [
    ["Ad Soyad", data.fullName],
    ["Telefon", data.phone],
    ["E-posta", data.email],
    ["Konu", data.subject],
    ["Mesaj", data.message],
  ];

  return `<table role="presentation" style="width:100%;border-collapse:collapse">${rows
    .map(([label, value]) => `<tr><th align="left" style="padding:10px;border-bottom:1px solid #e2e8f0;color:#0a2a5e;vertical-align:top">${escapeHtml(label)}</th><td style="padding:10px;border-bottom:1px solid #e2e8f0;color:#334155;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`)
    .join("")}</table>`;
}
