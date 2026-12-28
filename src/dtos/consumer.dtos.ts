import { z } from "zod";

export const CreateConsumerDto = z.object({
  authId: z.string().min(1),
  fullName: z.string().min(1),
  username: z.string().min(3),
  phoneNumber: z.string().min(5),
  dob: z.string(),
  gender: z.string(),
  country: z.string(),
  profilePicture: z.string().optional()
});
export type CreateConsumerInput = z.infer<typeof CreateConsumerDto>;

export const UpdateConsumerDto = z.object({
  fullName: z.string().min(1).optional(),
  username: z.string().min(3).optional(),
  phoneNumber: z.string().min(5).optional(),
  dob: z.string().optional(),
  gender: z.string().optional(),
  country: z.string().optional(),
});
export type UpdateConsumerInput = z.infer<typeof UpdateConsumerDto>;
