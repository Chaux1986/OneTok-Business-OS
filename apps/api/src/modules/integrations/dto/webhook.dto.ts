import { z } from "zod";

export const CreateWebhookEndpointDto = z.object({
  name: z.string().min(1),
  url: z.string().min(1),
  events: z.string().optional(),
  isActive: z.boolean().optional(),
});
export type CreateWebhookEndpointDtoType = z.infer<typeof CreateWebhookEndpointDto>;

export const UpdateWebhookEndpointDto = CreateWebhookEndpointDto.partial();
export type UpdateWebhookEndpointDtoType = z.infer<typeof UpdateWebhookEndpointDto>;
