import { api, json } from "@/lib/http";
import { requireGuest } from "@/lib/guests";
import { requestRecoveryPhone, verifyRecoveryPhone } from "@/lib/guest-recovery";

export const POST = api(async (request) => requestRecoveryPhone(await requireGuest(), await json(request)));
export const PATCH = api(async (request) => verifyRecoveryPhone(await requireGuest(), await json(request)));
