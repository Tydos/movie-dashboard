// Logout button; submitting the form ends the session and goes to the login page.
import { signOut } from "@/auth";

export function LogoutButton() {
  async function logOut() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <form action={logOut}>
      <button
        type="submit"
        className="rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
      >
        Log out
      </button>
    </form>
  );
}
