"use server";

import { revalidatePath } from "next/cache";
import { getCurrentProfile, type Role } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type CreateUserState = {
  ok?: boolean;
  error?: string;
  message?: string;
  // Dikembalikan agar form tidak kosong saat ada error validasi.
  values?: { fullName: string; email: string; role: Role };
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createUser(
  _prev: CreateUserState,
  formData: FormData,
): Promise<CreateUserState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "") as Role;
  const values = { fullName, email, role: role === "admin" ? "admin" : ("kasir" as Role) };

  // Server Action bisa dipanggil langsung lewat POST: pastikan pemanggilnya admin.
  const supabase = await createClient();
  const me = await getCurrentProfile(supabase);
  if (me?.role !== "admin") {
    return { error: "Hanya admin yang boleh menambah user.", values };
  }

  if (!fullName) return { error: "Nama wajib diisi.", values };
  if (!EMAIL.test(email)) return { error: "Format email tidak valid.", values };
  if (password.length < 8) return { error: "Password minimal 8 karakter.", values };
  if (role !== "admin" && role !== "kasir") return { error: "Role tidak valid.", values };

  const admin = createAdminClient();
  if (!admin) {
    return {
      error:
        "SUPABASE_SERVICE_ROLE_KEY belum diisi di .env.local. Isi key-nya lalu restart npm run dev.",
      values,
    };
  }

  const { data: created, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (error || !created.user) {
    if (error?.code === "email_exists" || error?.code === "user_already_exists") {
      return { error: "Email ini sudah terdaftar.", values };
    }
    if (error?.code === "weak_password") {
      return { error: "Password terlalu lemah. Gunakan yang lebih kuat.", values };
    }
    return { error: "Gagal membuat user. Coba lagi.", values };
  }

  // Profil dibuat otomatis oleh trigger dengan role 'kasir'; sesuaikan role & nama.
  const { error: profileError } = await admin
    .from("profiles")
    .update({ role, full_name: fullName })
    .eq("id", created.user.id);

  if (profileError) {
    console.error("[createUser] gagal update profil:", profileError.code, profileError.message);
    // Jangan tinggalkan user setengah jadi tanpa role yang benar.
    await admin.auth.admin.deleteUser(created.user.id);
    return { error: "Gagal menyimpan profil user. Tidak ada user yang dibuat.", values };
  }

  revalidatePath("/dashboard/users");
  return { ok: true, message: `Akun ${email} berhasil dibuat sebagai ${role}.` };
}
