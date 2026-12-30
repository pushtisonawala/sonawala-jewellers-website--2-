import { AppError } from "@/server/errors";
import { route } from "@/server/http";
import { saveImage } from "@/server/services/storage";

export const POST = route({ permission: "content.manage", limit: [30, 600] }, async ({ req }) => {
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) throw new AppError("NO_FILE", "Choose an image to upload.");
  return { url: await saveImage(file) };
});
