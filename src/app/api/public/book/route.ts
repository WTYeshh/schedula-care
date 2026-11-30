import { NextRequest, NextResponse } from "next/server";
import { BookingService } from "@/services/booking.service";
import { ValkeyService } from "@/services/valkey.service";
import { publicBookingSchema } from "@/lib/validations";

export async function POST(req: NextRequest) {
  try {
    // 1. IP Rate Limiting (Aiven Valkey)
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0] ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";

    const rateLimit = await ValkeyService.checkRateLimit(`booking:${ip}`, 20, 60);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many booking attempts. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const validated = publicBookingSchema.parse(body);

    // 2. Idempotency Check (Aiven Valkey)
    const idempotencyKey = validated.idempotencyKey || req.headers.get("x-idempotency-key");
    if (idempotencyKey) {
      const cachedResult = await ValkeyService.getIdempotencyResult(idempotencyKey);
      if (cachedResult) {
        return NextResponse.json(cachedResult);
      }

      const isFirst = await ValkeyService.checkAndSetIdempotency(idempotencyKey);
      if (!isFirst) {
        return NextResponse.json(
          { error: "A booking request with this key is already being processed." },
          { status: 409 }
        );
      }
    }

    // 3. Create Booking with atomic lock & database protection
    const booking = await BookingService.createBooking({
      appointmentTypeId: validated.appointmentTypeId,
      practitionerId: validated.practitionerId,
      guestName: validated.guestName,
      guestEmail: validated.guestEmail,
      guestPhone: validated.guestPhone,
      visitReason: validated.visitReason,
      patientType: validated.patientType,
      privacyConsent: validated.privacyConsent,
      guestNotes: validated.guestNotes,
      guestTimeZone: validated.guestTimeZone,
      startTime: validated.startTime,
    });

    const responseData = {
      success: true,
      booking: {
        id: booking.id,
        status: booking.status,
        startTime: booking.startTime,
        endTime: booking.endTime,
        meetingLink: booking.meetingLink,
        guestName: booking.guestName,
        guestEmail: booking.guestEmail,
        patientType: booking.patientType,
      },
    };

    // Save result if idempotency key used
    if (idempotencyKey) {
      await ValkeyService.saveIdempotencyResult(idempotencyKey, responseData);
    }

    return NextResponse.json(responseData, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create booking" },
      { status: 400 }
    );
  }
}
