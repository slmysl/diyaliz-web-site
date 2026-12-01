export type ContactSubmission = {
  fullName: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  kvkkConsent: true;
  website: string;
};

export type ContactValidationResult =
  | { ok: true; value: ContactSubmission; isHoneypot: boolean }
  | { ok: false; errors: Partial<Record<keyof ContactSubmission, string>> };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateContactSubmission(input: unknown): ContactValidationResult {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, errors: { fullName: "Form bilgileri geçersiz." } };
  }

  const data = input as Record<string, unknown>;
  const fullName = typeof data.fullName === "string" ? data.fullName.trim() : "";
  const phone = typeof data.phone === "string" ? data.phone.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim() : "";
  const subject = typeof data.subject === "string" ? data.subject.trim() : "";
  const message = typeof data.message === "string" ? data.message.trim() : "";
  const website = typeof data.website === "string" ? data.website.trim().slice(0, 500) : "";
  const errors: Partial<Record<keyof ContactSubmission, string>> = {};

  if (fullName.length < 2 || fullName.length > 120) errors.fullName = "Ad soyad 2–120 karakter arasında olmalıdır.";
  const digits = phone.replace(/\D/g, "");
  if (phone.length > 25 || digits.length < 10 || digits.length > 15) errors.phone = "Geçerli bir telefon numarası girin.";
  if (email.length > 254 || !emailPattern.test(email) || /[\r\n]/.test(email)) errors.email = "Geçerli bir e-posta adresi girin.";
  if (subject.length < 2 || subject.length > 120 || /[\r\n\x00-\x1f\x7f]/.test(subject)) errors.subject = "Konu 2–120 karakter olmalı ve satır sonu içermemelidir.";
  if (message.length < 10 || message.length > 4000) errors.message = "Mesaj 10–4000 karakter arasında olmalıdır.";
  if (data.kvkkConsent !== true && data.kvkkConsent !== "true") errors.kvkkConsent = "Devam etmek için bilgilendirmeyi onaylayın.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: { fullName, phone, email, subject, message, kvkkConsent: true, website },
    isHoneypot: website.length > 0,
  };
}
