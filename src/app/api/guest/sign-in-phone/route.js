import Guest from "@/models/Guest";
import { requireGuest } from "@/lib/guests";
import { setSignInPhone } from "@/lib/credentials";
import { api, json } from "@/lib/http";

export const PATCH = api(async (request) => {
  const { id } = await requireGuest();
  return setSignInPhone(Guest, id, await json(request));
});
