// Shows the user's photo, name and email, with fallbacks for missing Google data.
import { UserAvatar } from "@/components/UserAvatar";
import type { ProfileCardProps } from "@/types";

export function ProfileCard({ name, email, photoUrl }: ProfileCardProps) {
  const displayName = name ?? "Movie fan";

  return (
    <section className="flex items-center gap-4">
      <UserAvatar name={name} email={email} photoUrl={photoUrl} />
      <div>
        <p className="text-lg font-semibold">{displayName}</p>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{email}</p>
      </div>
    </section>
  );
}
