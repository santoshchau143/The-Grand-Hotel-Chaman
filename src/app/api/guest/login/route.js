import { api, json } from "@/lib/http";
import { signInGuest } from "@/lib/guests";

export const POST = api(async (request) => signInGuest(await json(request)));
