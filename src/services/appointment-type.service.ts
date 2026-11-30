import { prisma } from "@/lib/prisma";
import { ValkeyService } from "./valkey.service";

export interface CreateAppointmentTypeDTO {
  userId: string;
  title: string;
  slug?: string;
  description?: string;
  duration: number; // in minutes
  bufferTimeMinutes?: number;
  price?: number;
  mode?: string; // IN_PERSON, ONLINE
  locationType?: string;
  locationDetails?: string;
  color?: string;
  isActive?: boolean;
}

export interface UpdateAppointmentTypeDTO {
  title?: string;
  slug?: string;
  description?: string;
  duration?: number;
  bufferTimeMinutes?: number;
  price?: number;
  mode?: string;
  locationType?: string;
  locationDetails?: string;
  color?: string;
  isActive?: boolean;
}

function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-") // Replace spaces with -
    .replace(/[^\w-]+/g, "") // Remove all non-word chars
    .replace(/--+/g, "-"); // Replace multiple - with single -
}

export class AppointmentTypeService {
  static async listByUserId(userId: string) {
    return prisma.appointmentType.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { bookings: true },
        },
      },
    });
  }

  static async getById(id: string, userId: string) {
    return prisma.appointmentType.findFirst({
      where: { id, userId },
    });
  }

  static async getByUsernameAndSlug(username: string, slug: string) {
    const user = await prisma.userProfile.findUnique({
      where: { username: username.toLowerCase() },
      include: {
        user: {
          include: {
            appointmentTypes: {
              where: { slug, isActive: true },
            },
          },
        },
      },
    });

    if (!user || user.user.appointmentTypes.length === 0) {
      return null;
    }

    return {
      host: {
        id: user.userId,
        fullName: user.fullName,
        username: user.username,
        bio: user.bio,
        profileImage: user.profileImage,
        timeZone: user.timeZone,
        bufferTimeMinutes: user.bufferTimeMinutes,
        minNoticeHours: user.minNoticeHours,
        maxNoticeDays: user.maxNoticeDays,
      },
      appointmentType: user.user.appointmentTypes[0],
    };
  }

  static async create(dto: CreateAppointmentTypeDTO) {
    if (dto.duration <= 0) {
      throw new Error("Appointment duration must be at least 1 minute.");
    }

    let baseSlug = dto.slug ? slugify(dto.slug) : slugify(dto.title);
    if (!baseSlug) baseSlug = "appointment";

    // Ensure slug is unique for this host
    let finalSlug = baseSlug;
    let counter = 1;
    while (true) {
      const existing = await prisma.appointmentType.findUnique({
        where: {
          userId_slug: {
            userId: dto.userId,
            slug: finalSlug,
          },
        },
      });
      if (!existing) break;
      finalSlug = `${baseSlug}-${counter++}`;
    }

    const created = await prisma.appointmentType.create({
      data: {
        userId: dto.userId,
        title: dto.title.trim(),
        slug: finalSlug,
        description: dto.description?.trim(),
        duration: Number(dto.duration),
        bufferTimeMinutes: dto.bufferTimeMinutes !== undefined ? Number(dto.bufferTimeMinutes) : 10,
        price: dto.price !== undefined ? Number(dto.price) : 0,
        mode: dto.mode || "IN_PERSON",
        locationType: dto.locationType || (dto.mode === "ONLINE" ? "GOOGLE_MEET" : "IN_PERSON"),
        locationDetails: dto.locationDetails?.trim(),
        color: dto.color || "#000000",
        isActive: dto.isActive !== undefined ? dto.isActive : true,
      },
    });

    await ValkeyService.invalidateHostAvailability(dto.userId);
    return created;
  }

  static async update(id: string, userId: string, dto: UpdateAppointmentTypeDTO) {
    const existing = await prisma.appointmentType.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new Error("Appointment type not found or access denied.");
    }

    let finalSlug = existing.slug;
    if (dto.slug && slugify(dto.slug) !== existing.slug) {
      const baseSlug = slugify(dto.slug);
      finalSlug = baseSlug;
      let counter = 1;
      while (true) {
        const conflict = await prisma.appointmentType.findUnique({
          where: {
            userId_slug: {
              userId,
              slug: finalSlug,
            },
          },
        });
        if (!conflict || conflict.id === id) break;
        finalSlug = `${baseSlug}-${counter++}`;
      }
    }

    const updated = await prisma.appointmentType.update({
      where: { id },
      data: {
        title: dto.title !== undefined ? dto.title.trim() : undefined,
        slug: finalSlug,
        description: dto.description !== undefined ? dto.description?.trim() : undefined,
        duration: dto.duration !== undefined ? Number(dto.duration) : undefined,
        bufferTimeMinutes: dto.bufferTimeMinutes !== undefined ? Number(dto.bufferTimeMinutes) : undefined,
        price: dto.price !== undefined ? Number(dto.price) : undefined,
        mode: dto.mode !== undefined ? dto.mode : undefined,
        locationType: dto.locationType !== undefined ? dto.locationType : undefined,
        locationDetails: dto.locationDetails !== undefined ? dto.locationDetails?.trim() : undefined,
        color: dto.color !== undefined ? dto.color : undefined,
        isActive: dto.isActive !== undefined ? dto.isActive : undefined,
      },
    });

    await ValkeyService.invalidateHostAvailability(userId);
    return updated;
  }

  static async delete(id: string, userId: string) {
    const existing = await prisma.appointmentType.findFirst({
      where: { id, userId },
      include: {
        _count: {
          select: {
            bookings: {
              where: {
                status: { in: ["PENDING", "CONFIRMED"] },
              },
            },
          },
        },
      },
    });

    if (!existing) {
      throw new Error("Appointment type not found.");
    }

    if (existing._count.bookings > 0) {
      // Soft-deactivate if there are active bookings
      await prisma.appointmentType.update({
        where: { id },
        data: { isActive: false },
      });
      await ValkeyService.invalidateHostAvailability(userId);
      return { deactivated: true, message: "Deactivated appointment type because active bookings exist." };
    }

    await prisma.appointmentType.delete({
      where: { id },
    });

    await ValkeyService.invalidateHostAvailability(userId);
    return { deleted: true };
  }
}
