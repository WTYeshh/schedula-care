import { NextRequest, NextResponse } from "next/server";
import { BookingService } from "@/services/booking.service";

interface RouteParams {
  params: { id: string };
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const booking = await BookingService.getBookingById(params.id);

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      booking: {
        id: booking.id,
        status: booking.status,
        confirmedByGuest: booking.confirmedByGuest,
        startTime: booking.startTime,
        endTime: booking.endTime,
        meetingLink: booking.meetingLink,
        guestName: booking.guestName,
        guestEmail: booking.guestEmail,
        guestPhone: booking.guestPhone,
        visitReason: booking.visitReason,
        patientType: booking.patientType,
        guestNotes: booking.guestNotes,
        guestTimeZone: booking.guestTimeZone,
        cancellationReason: booking.cancellationReason,
        createdAt: booking.createdAt,
        appointmentType: {
          title: booking.appointmentType.title,
          description: booking.appointmentType.description,
          duration: booking.appointmentType.duration,
          bufferTimeMinutes: booking.appointmentType.bufferTimeMinutes,
          price: booking.appointmentType.price,
          mode: booking.appointmentType.mode,
          locationType: booking.appointmentType.locationType,
          locationDetails: booking.appointmentType.locationDetails,
          color: booking.appointmentType.color,
        },
        host: {
          fullName: booking.host.profile?.fullName,
          username: booking.host.profile?.username,
          timeZone: booking.host.profile?.timeZone,
          profileImage: booking.host.profile?.profileImage,
        },
        practitioner: booking.practitioner
          ? {
              name: booking.practitioner.name,
              title: booking.practitioner.title,
            }
          : null,
        privacyNotice: "Your data is private. Medical details are never exposed publicly.",
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load booking" },
      { status: 500 }
    );
  }
}
