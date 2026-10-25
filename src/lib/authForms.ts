import { z } from "zod";

export const emailSchema = z.string().trim().email("Saisis une adresse mail valide.").max(255, "Adresse mail trop longue.");
export const passwordSchema = z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères.").max(128, "Le mot de passe doit contenir au maximum 128 caractères.");
export const RECOVERY_KEY = "central.password-recovery";

export function isRecoveryHash(hash: string) {
  return new URLSearchParams(hash.replace(/^#/, "")).get("type") === "recovery";
}

export function authErrorMessage(error: { message?: string; code?: string; status?: number }) {
  if (error.status === 429 || error.code === "over_email_send_rate_limit") {
    return "Trop de demandes rapprochées. Patiente une minute avant de renvoyer le mail.";
  }
  if (error.code === "invalid_credentials") return "Adresse mail ou mot de passe incorrect.";
  if (error.code === "email_not_confirmed") return "Confirme ton adresse mail, ou renvoie le mail de confirmation.";
  if (error.code === "user_already_exists") return "Ce compte existe déjà. Connecte-toi ou réinitialise ton mot de passe.";
  if (error.code === "same_password") return "Choisis un mot de passe différent de l’ancien.";
  return error.message || "La demande a échoué. Réessaie dans un instant.";
}