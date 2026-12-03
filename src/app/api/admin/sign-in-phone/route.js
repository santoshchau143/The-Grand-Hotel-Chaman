import Admin from "@/models/Admin";
import { requireAdmin } from "@/lib/auth";
import { setSignInPhone } from "@/lib/credentials";
import { api, json } from "@/lib/http";

export const PATCH = api(async (request) => {
  const id = await requireAdmin();
  return setSignInPhone(Admin, id, await json(request));
});
