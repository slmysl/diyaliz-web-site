export type ManualAppointmentInput = {
  fullName: string;
  phone: string;
  email: string | null;
  preferredDate: Date;
  preferredTime: string;
  message: string | null;
  status: "PENDING" | "CONFIRMED" | "REJECTED" | "CANCELLED" | "COMPLETED";
  adminNote: string | null;
};

type ValidationResult = { data: ManualAppointmentInput } | { error: string };

const appointmentStatuses = new Set([
  "PENDING",
  "CONFIRMED",
  "REJECTED",
  "CANCELLED",
  "COMPLETED",
]);

export function validateManualAppointmentInput(value: unknown): ValidationResult {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { error: "Geçerli randevu bilgileri girin." };
  }
  const input = value as Record<string, unknown>;
  const fullName = typeof input.fullName === "string" ? input.fullName.trim() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const preferredDate = typeof input.preferredDate === "string" ? input.preferredDate : "";
  const preferredTime = typeof input.preferredTime === "string" ? input.preferredTime : "";
  const message = typeof input.message === "string" ? input.message.trim() : "";
  const adminNote = typeof input.adminNote === "string" ? input.adminNote.trim() : "";
  const status = input.status === undefined ? "PENDING" : input.status;

  if (fullName.length < 2 || fullName.length > 120) return { error: "Ad soyad 2 ile 120 karakter arasında olmalıdır." };
  const phoneDigits = phone.replace(/\D/g, "");
  if (phone.length > 25 || phoneDigits.length < 10 || phoneDigits.length > 15) return { error: "Geçerli bir telefon numarası girin." };
  if (input.email !== undefined && typeof input.email !== "string") return { error: "E-posta adresi geçersiz." };
  if (email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return { error: "Geçerli bir e-posta adresi girin." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) return { error: "Geçerli bir tarih seçin." };
  const parsedDate = new Date(`${preferredDate}T00:00:00.000Z`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== preferredDate) return { error: "Seçilen tarih geçerli değil." };
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(preferredTime)) return { error: "Geçerli bir saat girin." };
  if (input.message !== undefined && typeof input.message !== "string") return { error: "Mesaj alanı geçersiz." };
  if (message.length > 1000) return { error: "Mesaj en fazla 1000 karakter olabilir." };
  if (input.adminNote !== undefined && typeof input.adminNote !== "string") return { error: "Yönetici notu geçersiz." };
  if (adminNote.length > 1000) return { error: "Yönetici notu en fazla 1000 karakter olabilir." };
  if (typeof status !== "string" || !appointmentStatuses.has(status)) return { error: "Randevu durumu geçersiz." };

  return {
    data: {
      fullName,
      phone,
      email: email || null,
      preferredDate: parsedDate,
      preferredTime,
      message: message || null,
      status: status as ManualAppointmentInput["status"],
      adminNote: adminNote || null,
    },
  };
}
