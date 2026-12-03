import { requireGuest } from "@/lib/guests";
import { createGuestRecoveryCodes } from "@/lib/guest-recovery";
import { api, json } from "@/lib/http";

export const POST = api(async (request) => createGuestRecoveryCodes(await requireGuest(), await json(request)));
