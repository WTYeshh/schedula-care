import { prisma } from "@/lib/prisma";
import { KafkaService } from "./kafka.service";
import { KAFKA_TOPICS, WaitlistSlotOfferedPayload } from "@/contracts/events";
import { OutboxStatus } from "@prisma/client";

export class WaitlistService {
  /**
   * Adds a patient to the waiting list for an appointment type
   */
  static async joinWaitlist(data: {
    appointmentTypeId: string;
    patientName: string;
    patientEmail: string;
    patientPhone?: string;
    preferredDate?: Date;
    notes?: string;
  }) {
    const type = await prisma.appointmentType.findUnique({
      where: { id: data.appointmentTypeId },
      select: { userId: true, title: true },
    });

    if (!type) {
      throw new Error("Appointment type not found");
    }

    return prisma.waitlistEntry.create({
      data: {
        appointmentTypeId: data.appointmentTypeId,
        hostId: type.userId,
        patientName: data.patientName.trim(),
        patientEmail: data.patientEmail.trim().toLowerCase(),
        patientPhone: data.patientPhone?.trim(),
        preferredDate: data.preferredDate,
        notes: data.notes?.trim(),
        status: "WAITING",
      },
    });
  }

  /**
   * Automatically checks for waiting patients when an appointment is cancelled and offers the freed slot
   */
  static async checkAndOfferFreedSlot(
    appointmentTypeId: string,
    startTime: Date,
    endTime: Date
  ) {
    const nextInLine = await prisma.waitlistEntry.findFirst({
      where: {
        appointmentTypeId,
        status: "WAITING",
      },
      orderBy: { createdAt: "asc" },
      include: {
        appointmentType: true,
      },
    });

    if (!nextInLine) {
      return null;
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const claimUrl = `${appUrl}/book/claim?waitlistId=${nextInLine.id}&start=${encodeURIComponent(startTime.toISOString())}`;

    // Update waitlist entry status
    const updated = await prisma.waitlistEntry.update({
      where: { id: nextInLine.id },
      data: {
        status: "OFFERED",
        offeredSlotStart: startTime,
        offeredSlotEnd: endTime,
      },
    });

    const payload: WaitlistSlotOfferedPayload = {
      waitlistEntryId: updated.id,
      appointmentTypeId: updated.appointmentTypeId,
      appointmentTitle: nextInLine.appointmentType.title,
      patientName: updated.patientName,
      patientEmail: updated.patientEmail,
      patientPhone: updated.patientPhone,
      offeredSlotStart: startTime.toISOString(),
      offeredSlotEnd: endTime.toISOString(),
      claimUrl,
    };

    // 1. Transactional Outbox Event
    await prisma.outboxEvent.create({
      data: {
        aggregateType: "WAITLIST",
        aggregateId: updated.id,
        eventType: KAFKA_TOPICS.WAITLIST_SLOT_OFFERED,
        payload: payload as any,
        status: OutboxStatus.PENDING,
      },
    });

    // 2. Publish to Kafka
    await KafkaService.publishWaitlistSlotOffered(payload);

    console.log(`[Waitlist] Automatically offered freed slot to ${updated.patientName} (${updated.patientEmail})`);
    return updated;
  }
}
