import { z } from "zod";

/* Schéma de validation du formulaire de contact — partagé client et serveur */
export const contactSchema = z.object({
  nom: z.string().min(2, "Écrivez au moins 2 caractères, pour que je sache à qui répondre"),
  email: z.string().email("Cette adresse semble incomplète. Exemple : camille@exemple.com"),
  entreprise: z.string().optional(),
  sujet: z.string().min(5, "Quelques mots de plus : 5 caractères au moins"),
  message: z.string().min(20, "Une phrase de plus : 20 caractères au moins").max(1000, "Raccourcissez un peu : 1 000 caractères au plus"),
});

export type ContactFormData = z.infer<typeof contactSchema>;
