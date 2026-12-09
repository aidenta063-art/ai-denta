import { z } from "zod";
import { emailSchema, passwordSchema } from "@/lib/validation/auth.schema";
import { AdminPermission } from "@/generated/prisma/enums";

export const limitedAdminFormSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: emailSchema,
  password: passwordSchema,
  permissions: z.array(z.nativeEnum(AdminPermission)),
});

export type LimitedAdminFormInput = z.infer<typeof limitedAdminFormSchema>;
