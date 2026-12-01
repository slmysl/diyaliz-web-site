import type { Prisma } from "@prisma/client";

type AppointmentDeleteTransaction = Pick<Prisma.TransactionClient, "appointment" | "appointmentActionLog">;

export async function deleteAppointmentWithAudit(
  tx: AppointmentDeleteTransaction,
  appointmentId: string,
  adminUserId: string,
) {
  const appointment = await tx.appointment.findUnique({
    where: { id: appointmentId },
    select: { id: true, fullName: true, preferredDate: true, preferredTime: true },
  });
  if (!appointment) return null;

  const date = appointment.preferredDate.toISOString().slice(0, 10);
  await tx.appointmentActionLog.create({
    data: {
      appointmentId: appointment.id,
      adminUserId,
      action: "ADMIN_DELETE",
      details: `Kalıcı silme: ${appointment.fullName} (${date} ${appointment.preferredTime}) · Kayıt ${appointment.id}`.slice(0, 1000),
    },
  });
  await tx.appointment.delete({ where: { id: appointment.id } });

  return appointment;
}
