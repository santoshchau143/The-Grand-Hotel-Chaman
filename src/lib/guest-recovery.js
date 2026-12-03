import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { after } from "next/server";
import Guest from "../models/Guest.js";
import SmsLimit from "../models/SmsLimit.js";
import { authenticateAccount, emailField, loginPassword } from "./credentials.js";
import { newGuestPassword } from "./guests.js";
import { field, phone, RequestError } from "./http.js";
import { connectDB } from "./mongodb.js";
import { deliverCode, recoveryChannels } from "./otp-delivery.js";

const reset = "passwordReset";
const enrollment = "phoneVerification";
const maxAttempts = 5;
const cooldown = 90_000;
const sendWindow = 60 * 60_000;
const lifetime = 10 * 60_000;
export const passwordResetGrantSeconds = 10 * 60;

function recoveryDigest(value) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error("JWT_SECRET is missing or too short.");
  return createHmac("sha256", secret).update(value).digest("hex");
}

function codeDigest(requestId, code) {
  return recoveryDigest("guest-otp:" + requestId + ":" + code);
}

async function sendCode(channel, recipient, code, purpose) {
  if (channel === "sms") {
    const hour = Math.floor(Date.now() / sendWindow);
    const id = recoveryDigest("guest-sms-limit:" + hour + ":" + recipient);
    try {
      await SmsLimit.updateOne({ _id: id, count: { $lt: 5 } }, {
        $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((hour + 1) * sendWindow) },
      }, { upsert: true });
    } catch (error) {
      if (error.code === 11000) throw new RequestError("Wait before requesting another code for this mobile number.", 429);
      throw error;
    }
  }
  await deliverCode(channel, recipient, code, purpose);
}

function versionFilter(version) {
  return version ? { sessionVersion: version } : { sessionVersion: { $in: [0, null] } };
}

function backupCodeDigest(email, code) {
  return recoveryDigest("guest-backup-code:" + email + ":" + code);
}

export async function createGuestRecoveryCodes(guest, input) {
  const account = await authenticateAccount(Guest, { _id: guest.id }, loginPassword(input.password));
  if ((account.sessionVersion ?? 0) !== guest.version) throw new RequestError("Sign in again to continue.", 401);
  const codes = Array.from({ length: 8 }, () => randomBytes(16).toString("hex").toUpperCase());
  const recoveryCodeDigests = codes.map((code) => backupCodeDigest(account.email, code));
  const result = await Guest.updateOne(
    { _id: guest.id, ...versionFilter(guest.version) },
    { $set: { recoveryCodeDigests } },
  );
  if (!result.matchedCount) throw new RequestError("Sign in again to continue.", 401);
  return { codes: codes.map((code) => code.match(/.{8}/g).join("-")) };
}

async function reserveCode(account, purpose, requestId, destinationPhone) {
  const previous = account[purpose];
  const now = Date.now();
  if (purpose === reset && +previous?.grantExpiresAt > now) return null;
  if (now - +previous?.sentAt < cooldown) return null;
  const sameWindow = now - +previous?.windowStart < sendWindow;
  const sendCount = sameWindow ? previous.sendCount + 1 : 1;
  if (sendCount > 5) return null;
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const filter = {
    _id: account._id,
    ...versionFilter(account.sessionVersion),
    [purpose + ".sentAt"]: previous?.sentAt ?? { $exists: false },
    ...(purpose === reset && { $or: [
      { "passwordReset.grantExpiresAt": { $exists: false } },
      { "passwordReset.grantExpiresAt": { $lte: new Date(now) } },
    ] }),
    ...(purpose === enrollment && { recoveryPhone: { $exists: false } }),
  };
  const result = await Guest.updateOne(filter, {
    $set: {
      [purpose]: {
        requestId, digest: codeDigest(requestId, code), attempts: 0,
        sentAt: new Date(now), expiresAt: new Date(now + lifetime),
        windowStart: sameWindow ? previous.windowStart : new Date(now), sendCount,
        ...(destinationPhone && { phone: destinationPhone }),
      },
    },
  });
  return result.modifiedCount ? code : null;
}

async function claimCode(input, purpose, owner = {}) {
  const { requestId, code } = input;
  const invalid = new RequestError("The code is invalid or expired. Request a new code if needed.");
  if (typeof requestId !== "string" || !/^[a-f\d]{48}$/.test(requestId) || typeof code !== "string" || !/^\d{6}$/.test(code)) {
    throw invalid;
  }
  await connectDB();
  const filter = {
    ...owner,
    [purpose + ".requestId"]: requestId,
    [purpose + ".expiresAt"]: { $gt: new Date() },
  };
  const account = await Guest.findOneAndUpdate(
    { ...filter, [purpose + ".attempts"]: { $lt: maxAttempts } },
    { $inc: { [purpose + ".attempts"]: 1 } },
  ).select("+" + purpose).lean();
  if (!account) throw invalid;
  const supplied = Buffer.from(codeDigest(requestId, code), "hex");
  const saved = Buffer.from(account[purpose].digest, "hex");
  if (!timingSafeEqual(supplied, saved)) throw invalid;
  return { account, filter: { ...filter, _id: account._id, [purpose + ".expiresAt"]: { $gt: new Date() } } };
}

export async function requestPasswordReset(input) {
  const identifier = field(input.identifier, "email or mobile number", 254);
  const channel = input.channel ?? (identifier.includes("@") ? "email" : "sms");
  if (channel !== "email" && channel !== "sms") throw new RequestError("Choose SMS or email to receive a code.");
  const contact = channel === "email" ? emailField(identifier) : "+91" + phone(identifier);
  if (!recoveryChannels()[channel]) throw new RequestError("This delivery method is currently unavailable.", 503);
  const requestId = randomBytes(24).toString("hex");
  await connectDB();
  const identity = channel === "email" ? { email: contact } : { recoveryPhone: contact };
  const accounts = await Guest.find(identity).select("+passwordReset").limit(2).lean();
  if (accounts.length === 1) {
    const code = await reserveCode(accounts[0], reset, requestId);
    if (code) {
      after(async () => {
        try {
          await sendCode(channel, contact, code, "password reset");
        } catch (error) {
          console.error("Guest reset delivery failed:", error?.name);
        }
      });
    }
  }
  return { requestId };
}

function grantDigest(requestId, grant) {
  return recoveryDigest("guest-reset-grant:" + requestId + ":" + grant);
}

export async function verifyPasswordResetCode(input) {
  const { filter } = await claimCode(input, reset);
  const grant = randomBytes(32).toString("hex");
  const result = await Guest.updateOne(filter, {
    $set: {
      "passwordReset.grantDigest": grantDigest(input.requestId, grant),
      "passwordReset.grantExpiresAt": new Date(Date.now() + passwordResetGrantSeconds * 1000),
    },
    $unset: { "passwordReset.digest": "", "passwordReset.expiresAt": "", "passwordReset.attempts": "" },
  });
  if (!result.modifiedCount) throw new RequestError("The code is invalid or expired.");
  return grant;
}

export async function resetGuestPassword(input, grant) {
  const { requestId } = input;
  const invalid = new RequestError("Your reset session is invalid or expired. Request a new code.", 401);
  if (typeof requestId !== "string" || !/^[a-f\d]{48}$/.test(requestId) || !/^[a-f\d]{64}$/.test(grant ?? "")) {
    throw invalid;
  }
  const password = newGuestPassword(input);
  await connectDB();
  const filter = {
    "passwordReset.requestId": requestId,
    "passwordReset.grantDigest": grantDigest(requestId, grant),
    "passwordReset.grantExpiresAt": { $gt: new Date() },
  };
  if (!await Guest.exists(filter)) throw invalid;
  const passwordHash = await bcrypt.hash(password, 12);
  const result = await Guest.updateOne(
    { ...filter, "passwordReset.grantExpiresAt": { $gt: new Date() } },
    passwordResetUpdate(passwordHash),
  );
  if (!result.modifiedCount) throw invalid;
}

function passwordResetUpdate(passwordHash) {
  return {
    $set: { passwordHash, failedAttempts: 0 },
    $inc: { sessionVersion: 1 },
    $unset: { passwordReset: "", phoneVerification: "", attemptWindow: "" },
  };
}

export async function resetWithGuestRecoveryCode(input) {
  const email = emailField(input.identifier);
  const code = field(input.backupCode, "backup code", 64).replace(/[\s-]/g, "").toUpperCase();
  const invalid = new RequestError("The email address or backup code is invalid.");
  if (!/^[A-F0-9]{32}$/.test(code)) throw invalid;
  const password = newGuestPassword(input);
  const digest = backupCodeDigest(email, code);
  await connectDB();
  const filter = { email, recoveryCodeDigests: digest };
  const account = await Guest.findOne(filter).select("sessionVersion").lean();
  if (!account) throw invalid;

  const passwordHash = await bcrypt.hash(password, 12);
  const result = await Guest.updateOne(
    { ...filter, _id: account._id, ...versionFilter(account.sessionVersion) },
    { ...passwordResetUpdate(passwordHash), $pull: { recoveryCodeDigests: digest } },
  );
  if (!result.modifiedCount) throw invalid;
}

export async function requestRecoveryPhone(guest, input) {
  if (!recoveryChannels().sms) throw new RequestError("SMS verification is currently unavailable.", 503);
  const number = "+91" + phone(input.phone);
  const password = loginPassword(input.password);
  const account = await Guest.findById(guest.id).select("+phoneVerification").lean();
  if (!account || account.recoveryPhone) throw new RequestError("A recovery phone is already linked.", 409);
  const authenticated = await authenticateAccount(Guest, { _id: guest.id }, password);
  if ((authenticated.sessionVersion ?? 0) !== guest.version) throw new RequestError("Sign in again to continue.", 401);
  const requestId = randomBytes(24).toString("hex");
  const code = await reserveCode(account, enrollment, requestId, number);
  if (!code) throw new RequestError("Wait before requesting another code.", 429);
  await sendCode("sms", number, code, "phone verification");
  return { requestId };
}

export async function verifyRecoveryPhone(guest, input) {
  const { account, filter } = await claimCode(input, enrollment, {
    _id: guest.id, ...versionFilter(guest.version), recoveryPhone: { $exists: false },
  });
  const number = account.phoneVerification.phone;
  const duplicate = new RequestError("This mobile number is already linked for recovery.", 409);
  await Guest.init();
  if (await Guest.exists({ recoveryPhone: number, _id: { $ne: account._id } })) throw duplicate;
  try {
    const result = await Guest.updateOne(filter, {
      $set: { recoveryPhone: number, recoveryPhoneClaim: number },
      $unset: { phoneVerification: "" },
    });
    if (!result.modifiedCount) throw new RequestError("The code is invalid or expired.");
  } catch (error) {
    if (error.code === 11000) throw duplicate;
    throw error;
  }
  return { success: true };
}

