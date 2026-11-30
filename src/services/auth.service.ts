import { prisma } from "@/lib/prisma";
import { hashPassword, comparePassword, createSessionToken, SessionPayload } from "@/lib/auth";
import { ValkeyService } from "./valkey.service";

export interface RegisterDTO {
  email: string;
  password: string;
  fullName: string;
  username: string;
  timeZone?: string;
}

export interface LoginDTO {
  email: string;
  password: string;
}

export class AuthService {
  static async register(dto: RegisterDTO): Promise<{ sessionToken: string; user: SessionPayload }> {
    const email = dto.email.trim().toLowerCase();
    const username = dto.username.trim().toLowerCase();

    // 1. Check unique email
    const existingEmail = await prisma.user.findUnique({
      where: { email },
    });
    if (existingEmail) {
      throw new Error("An account with this email address already exists.");
    }

    // 2. Check unique username
    const existingUsername = await prisma.userProfile.findUnique({
      where: { username },
    });
    if (existingUsername) {
      throw new Error("This booking link username is already taken. Please choose another.");
    }

    const passwordHash = await hashPassword(dto.password);
    const timeZone = dto.timeZone || "UTC";

    // 3. Create User, Profile, Default Availability Rules & Appointment Type inside transaction
    const newUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          role: "HOST",
          profile: {
            create: {
              fullName: dto.fullName.trim(),
              username,
              timeZone,
              bio: `Welcome to my booking page! Choose an appointment type below to get started.`,
              bufferTimeMinutes: 10,
              minNoticeHours: 2,
              maxNoticeDays: 60,
            },
          },
        },
        include: {
          profile: true,
        },
      });

      // Default weekly availability rules (Monday - Friday 9:00 - 17:00 with lunch break)
      const weekDays = [
        { dayOfWeek: 1, isEnabled: true }, // Monday
        { dayOfWeek: 2, isEnabled: true }, // Tuesday
        { dayOfWeek: 3, isEnabled: true }, // Wednesday
        { dayOfWeek: 4, isEnabled: true }, // Thursday
        { dayOfWeek: 5, isEnabled: true }, // Friday
        { dayOfWeek: 6, isEnabled: false }, // Saturday
        { dayOfWeek: 0, isEnabled: false }, // Sunday
      ];

      for (const day of weekDays) {
        const rule = await tx.availabilityRule.create({
          data: {
            userId: user.id,
            dayOfWeek: day.dayOfWeek,
            startTime: "09:00",
            endTime: "17:00",
            isEnabled: day.isEnabled,
          },
        });

        // Add lunch break for weekdays
        if (day.isEnabled) {
          await tx.availabilityBreak.create({
            data: {
              availabilityRuleId: rule.id,
              startTime: "12:00",
              endTime: "13:00",
              label: "Lunch Break",
            },
          });
        }
      }

      // Create a default starter appointment type
      await tx.appointmentType.create({
        data: {
          userId: user.id,
          title: "30-Minute Consultation",
          slug: "consultation-30m",
          description: "One-on-one session to discuss project scope, strategy, or general questions.",
          duration: 30,
          locationType: "GOOGLE_MEET",
          locationDetails: "https://meet.google.com/new",
          color: "#2563EB",
          isActive: true,
        },
      });

      return user;
    });

    const sessionPayload: SessionPayload = {
      userId: newUser.id,
      email: newUser.email,
      username: newUser.profile!.username,
      fullName: newUser.profile!.fullName,
      role: newUser.role,
    };

    const sessionToken = await createSessionToken(sessionPayload);

    // Warm Valkey profile cache
    await ValkeyService.setCachedProfile(username, {
      id: newUser.profile!.id,
      userId: newUser.id,
      fullName: newUser.profile!.fullName,
      username: newUser.profile!.username,
      bio: newUser.profile!.bio,
      profileImage: newUser.profile!.profileImage,
      timeZone: newUser.profile!.timeZone,
    });

    return { sessionToken, user: sessionPayload };
  }

  static async login(dto: LoginDTO): Promise<{ sessionToken: string; user: SessionPayload }> {
    const email = dto.email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email },
      include: { profile: true },
    });

    if (!user || !user.profile) {
      throw new Error("Invalid email or password.");
    }

    const isValidPassword = await comparePassword(dto.password, user.passwordHash);
    if (!isValidPassword) {
      throw new Error("Invalid email or password.");
    }

    const sessionPayload: SessionPayload = {
      userId: user.id,
      email: user.email,
      username: user.profile.username,
      fullName: user.profile.fullName,
      role: user.role,
    };

    const sessionToken = await createSessionToken(sessionPayload);
    return { sessionToken, user: sessionPayload };
  }
}
