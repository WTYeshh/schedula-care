import { prisma } from "@/lib/prisma";
import { ValkeyService } from "./valkey.service";
import { hashPassword, comparePassword } from "@/lib/auth";

export interface UpdateProfileDTO {
  fullName?: string;
  username?: string;
  bio?: string;
  profileImage?: string;
  timeZone?: string;
  bufferTimeMinutes?: number;
  minNoticeHours?: number;
  maxNoticeDays?: number;
}

export class UserService {
  static async getProfileByUsername(username: string) {
    const normalizedUsername = username.trim().toLowerCase();

    // 1. Try Valkey cache
    const cached = await ValkeyService.getCachedProfile(normalizedUsername);
    if (cached) {
      return cached;
    }

    // 2. Fetch from PostgreSQL
    const profile = await prisma.userProfile.findUnique({
      where: { username: normalizedUsername },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            createdAt: true,
            appointmentTypes: {
              where: { isActive: true },
              orderBy: { createdAt: "asc" },
            },
          },
        },
      },
    });

    if (!profile) return null;

    // Cache in Valkey
    await ValkeyService.setCachedProfile(normalizedUsername, profile);
    return profile;
  }

  static async getProfileByUserId(userId: string) {
    return prisma.userProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            createdAt: true,
          },
        },
      },
    });
  }

  static async updateProfile(userId: string, dto: UpdateProfileDTO) {
    const existing = await prisma.userProfile.findUnique({
      where: { userId },
    });

    if (!existing) {
      throw new Error("User profile not found.");
    }

    // Check username uniqueness if changed
    if (dto.username && dto.username.toLowerCase() !== existing.username.toLowerCase()) {
      const conflict = await prisma.userProfile.findUnique({
        where: { username: dto.username.toLowerCase() },
      });
      if (conflict) {
        throw new Error("This username is already taken.");
      }
    }

    const updated = await prisma.userProfile.update({
      where: { userId },
      data: {
        fullName: dto.fullName !== undefined ? dto.fullName.trim() : undefined,
        username: dto.username !== undefined ? dto.username.trim().toLowerCase() : undefined,
        bio: dto.bio !== undefined ? dto.bio : undefined,
        profileImage: dto.profileImage !== undefined ? dto.profileImage : undefined,
        timeZone: dto.timeZone !== undefined ? dto.timeZone : undefined,
        bufferTimeMinutes: dto.bufferTimeMinutes !== undefined ? Number(dto.bufferTimeMinutes) : undefined,
        minNoticeHours: dto.minNoticeHours !== undefined ? Number(dto.minNoticeHours) : undefined,
        maxNoticeDays: dto.maxNoticeDays !== undefined ? Number(dto.maxNoticeDays) : undefined,
      },
    });

    // Invalidate old and new username caches
    await ValkeyService.invalidateProfile(existing.username);
    if (dto.username && dto.username !== existing.username) {
      await ValkeyService.invalidateProfile(dto.username);
    }
    await ValkeyService.invalidateHostAvailability(userId);

    return updated;
  }

  static async changePassword(userId: string, currentPass: string, newPass: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("User not found.");

    const isValid = await comparePassword(currentPass, user.passwordHash);
    if (!isValid) throw new Error("Incorrect current password.");

    const newHash = await hashPassword(newPass);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });

    return true;
  }
}
