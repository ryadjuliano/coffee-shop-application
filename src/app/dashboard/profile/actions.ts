"use server";

import { revalidatePath } from "next/cache";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type ProfileState = { ok?: boolean; error?: string; message?: string };

export async function updateProfile(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  if (!fullName) return { error: "Nama wajib diisi." };
  if (fullName.length > 80) return { error: "Nama maksimal 80 karakter." };

  const supabase = await createClient();
  const me = await getCurrentProfile(supabase);
  if (!me) return { error: "Sesi habis, silakan masuk lagi." };

  // Hanya baris milik sendiri; role/status/email dijaga trigger & RLS di database.
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName })
    .eq("id", me.id);
  if (error) return { error: "Gagal menyimpan profil. Coba lagi." };

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Profil disimpan." };
}

export async function changePassword(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const current = String(formData.get("current_password") ?? "");
  const next = String(formData.get("new_password") ?? "");
  const confirm = String(formData.get("confirm_password") ?? "");

  if (next.length < 8) return { error: "Password baru minimal 8 karakter." };
  if (next !== confirm) return { error: "Konfirmasi password tidak sama." };
  if (next === current) return { error: "Password baru harus berbeda dari yang lama." };

  const supabase = await createClient();
  const me = await getCurrentProfile(supabase);
  if (!me) return { error: "Sesi habis, silakan masuk lagi." };

  // Verifikasi password lama dulu, supaya sesi yang "dipinjam" tidak bisa mengganti password.
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: me.email,
    password: current,
  });
  if (verifyError) return { error: "Password lama salah." };

  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) {
    if (error.code === "weak_password") {
      return { error: "Password baru terlalu lemah. Gunakan yang lebih kuat." };
    }
    if (error.code === "same_password") {
      return { error: "Password baru harus berbeda dari yang lama." };
    }
    return { error: "Gagal mengganti password. Coba lagi." };
  }

  return { ok: true, message: "Password berhasil diganti." };
}
