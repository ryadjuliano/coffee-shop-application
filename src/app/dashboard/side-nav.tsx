import { connection } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Nav } from "./nav";

/** Menu sidebar sesuai role akun yang sedang login. */
export async function SideNav() {
  await connection();
  const supabase = await createClient();
  const me = await getCurrentProfile(supabase);
  return <Nav role={me?.role ?? "kasir"} />;
}
