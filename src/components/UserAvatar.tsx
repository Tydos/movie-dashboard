// Shows the user's Google photo, or their initials when there is no photo.
import Image from "next/image";
import { getInitials } from "@/lib/users/getInitials";
import type { UserAvatarProps } from "@/types";

export function UserAvatar({ name, email, photoUrl }: UserAvatarProps) {
  if (photoUrl) {
    return (
      <Image
        src={photoUrl}
        alt={name ?? "Profile photo"}
        width={64}
        height={64}
        className="h-16 w-16 rounded-full object-cover"
      />
    );
  }

  return (
    <div
      aria-label="Profile initials"
      className="flex h-16 w-16 items-center justify-center rounded-full bg-zinc-200 text-xl font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
    >
      {getInitials(name, email)}
    </div>
  );
}
