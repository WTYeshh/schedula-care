import { UserService } from "@/services/user.service";
import { notFound } from "next/navigation";
import Link from "next/link";
import ThemeToggle from "@/components/theme/ThemeToggle";
import { Clock, MapPin, Video, ArrowRight, Globe, ShieldCheck, DollarSign } from "lucide-react";

interface Props {
  params: { username: string };
}

export default async function PublicHostPage({ params }: Props) {
  const profile = await UserService.getProfileByUsername(params.username);

  if (!profile) {
    notFound();
  }

  const appointmentTypes = profile.user?.appointmentTypes || [];

  return (
    <div className="min-h-screen bg-transparent text-black dark:text-white py-12 px-4 sm:px-6 lg:px-8 flex flex-col justify-between font-sans">
      {/* Top bar with Theme Toggle */}
      <div className="max-w-xl w-full mx-auto flex items-center justify-between pb-6 border-b border-neutral-200 dark:border-neutral-800 font-mono">
        <Link href="/" className="font-bold uppercase tracking-wider text-xs">
          Schedula // Health & Wellness
        </Link>
        <ThemeToggle />
      </div>

      <div className="max-w-xl w-full mx-auto my-8 space-y-6">
        {/* Practice Profile Card */}
        <div className="border border-neutral-300 dark:border-neutral-800 p-6 sm:p-8 text-center bg-white/90 dark:bg-black/90 backdrop-blur-md">
          <div className="w-16 h-16 bg-black dark:bg-white text-white dark:text-black font-bold text-xl flex items-center justify-center mx-auto mb-4 border border-black dark:border-white">
            {profile.profileImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.profileImage}
                alt={profile.fullName}
                className="w-full h-full object-cover"
              />
            ) : (
              profile.fullName.charAt(0).toUpperCase()
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold uppercase tracking-tight">
            {profile.fullName}
          </h1>
          <p className="text-xs text-neutral-500 font-mono mt-0.5">@{profile.username}</p>

          {profile.bio && (
            <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-3 max-w-md mx-auto leading-relaxed">
              {profile.bio}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 font-mono text-[10px]">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-neutral-300 dark:border-neutral-700 uppercase text-neutral-500">
              <Globe className="w-3 h-3 text-neutral-400" />
              <span>Timezone: {profile.timeZone}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-neutral-300 dark:border-neutral-700 uppercase text-neutral-500">
              <ShieldCheck className="w-3 h-3 text-neutral-400" />
              <span>Your data is private</span>
            </span>
          </div>
        </div>

        {/* Available Services / Appointment Types */}
        <div className="space-y-3 font-mono">
          <span className="text-[10px] uppercase tracking-widest text-neutral-500 block px-1">
            // Available Practice Services
          </span>

          {appointmentTypes.length === 0 ? (
            <div className="border border-neutral-200 dark:border-neutral-800 p-8 text-center text-neutral-400 text-xs font-mono">
              No active services available right now.
            </div>
          ) : (
            appointmentTypes.map((type: any) => (
              <Link
                key={type.id}
                href={`/book/${profile.username}/${type.slug}`}
                className="group block border border-neutral-300 dark:border-neutral-800 hover:border-black dark:hover:border-white p-5 transition-colors bg-white/90 dark:bg-black/90 backdrop-blur-md"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-black dark:text-white group-hover:underline">
                      {type.title}
                    </h2>

                    {type.description && (
                      <p className="text-xs text-neutral-500 line-clamp-2 font-sans">
                        {type.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-600 dark:text-neutral-400 pt-2 font-mono">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-neutral-400" />
                        {type.duration} mins session (+{type.bufferTimeMinutes || 10}m buffer)
                      </span>
                      <span className="inline-flex items-center gap-1">
                        {type.mode === "ONLINE" ? (
                          <Video className="w-3.5 h-3.5 text-neutral-400" />
                        ) : (
                          <MapPin className="w-3.5 h-3.5 text-neutral-400" />
                        )}
                        <span>{type.mode === "ONLINE" ? "Online Telehealth" : "In-Person"}</span>
                      </span>
                      {type.price !== undefined && type.price !== null && (
                        <span className="inline-flex items-center gap-0.5 font-bold text-black dark:text-white">
                          <DollarSign className="w-3 h-3 text-neutral-400" />
                          <span>{type.price > 0 ? `$${type.price.toFixed(2)}` : "Free"}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="w-8 h-8 border border-neutral-300 dark:border-neutral-700 flex items-center justify-center group-hover:border-black dark:group-hover:border-white group-hover:bg-black group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-black transition-colors shrink-0">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>

      <footer className="max-w-xl w-full mx-auto text-center pt-6 text-[10px] font-mono text-neutral-400">
        <span>Schedula Health // Double-Booking Protected by Aiven PostgreSQL</span>
      </footer>
    </div>
  );
}
