import { api, json } from "@/lib/http";
import { registerGuest } from "@/lib/guests";

export const POST = api(async (request) => registerGuest(await json(request)));
