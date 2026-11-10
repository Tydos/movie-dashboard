// Builds one or two letters to show in place of a missing profile photo.
export function getInitials(name: string | null, email: string): string {
  const source = name?.trim() || email.trim();
  if (source.length === 0) {
    return "?";
  }

  const words = source.split(/\s+/);
  const firstLetter = words[0].charAt(0);
  const lastLetter = words.length > 1 ? words[words.length - 1].charAt(0) : "";

  return (firstLetter + lastLetter).toUpperCase();
}
