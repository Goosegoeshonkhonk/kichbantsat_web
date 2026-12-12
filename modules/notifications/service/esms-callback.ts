import { timingSafeEqual } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { withService } from "@/db/client";
import { notificationsLog } from "@/db/schema";
import { isFinalEsmsCallback, shouldIgnoreEsmsProgressCallback, type EsmsCallbackStatusCode } from "../domain/esms-status";

function sameSecret(received: string | null, expected: string | undefined) {
  if (!received || !expected || expected.length < 32 || expected.length > 256) return false;
  const left = Buffer.from(received);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

function count(value: string | null) {
  if (value === null) return 0;
  if (!/^\d{1,9}$/.test(value)) return null;
  return Number(value);
}

export async function processEsmsCallback(url: URL) {
  if (!sameSecret(url.searchParams.get("token"), process.env.ESMS_CALLBACK_TOKEN)) {
    return { status: process.env.ESMS_CALLBACK_TOKEN ? 401 : 503, message: "Unauthorized" };
  }

  const smsId = url.searchParams.get("SMSID");
  const status = url.searchParams.get("SendStatus");
  const successes = count(url.searchParams.get("SendSuccess"));
  const failures = count(url.searchParams.get("SendFailed"));
  if (!smsId || smsId.length > 128 || !/^[a-zA-Z0-9-]+$/.test(smsId) || !["1", "2", "4", "5", "7"].includes(status ?? "") || successes === null || failures === null) {
    return { status: 400, message: "Invalid callback" };
  }

  const providerStatus = status === "4"
    ? "Từ chối gửi"
    : status === "5" && successes + failures > 0
      ? failures === 0 ? `Đã gửi ${successes}/${successes} tin` : successes === 0 ? `Thất bại ${failures} tin` : `Gửi một phần: ${successes} thành công, ${failures} thất bại`
      : status === "5" ? "Hoàn tất, eSMS chưa gửi số liệu chi tiết"
        : status === "7" ? "Đã gửi, đang chờ báo cáo cuối"
          : status === "2" ? "Đang chờ gửi" : "Đang chờ duyệt";
  const failed = status === "4" || (status === "5" && successes === 0 && failures > 0);
  const statusCode = status as EsmsCallbackStatusCode;
  const finalStatus = isFinalEsmsCallback(statusCode);
  const nextProviderStatus = `${statusCode} | ${providerStatus}`;
  const failureMessage = `eSMS callback báo lỗi: ${providerStatus}`;

  const updated = await withService(async (tx) => {
    const [log] = await tx.select({ id: notificationsLog.id, status: notificationsLog.status, providerStatus: notificationsLog.providerStatus, lastError: notificationsLog.lastError })
      .from(notificationsLog)
      .where(and(eq(notificationsLog.channel, "sms"), eq(notificationsLog.providerMessageId, smsId)))
      .for("update");
    if (!log) return false;
    const ignoreProgress = shouldIgnoreEsmsProgressCallback(log.providerStatus, statusCode);
    await tx.update(notificationsLog).set({
      status: ignoreProgress ? log.status : finalStatus ? failed ? "failed" : "sent" : log.status,
      providerStatus: ignoreProgress ? log.providerStatus : nextProviderStatus,
      lastError: ignoreProgress ? log.lastError : finalStatus ? failed ? failureMessage : null : log.lastError,
    }).where(eq(notificationsLog.id, log.id));
    return true;
  });

  return updated ? { status: 200, message: "OK" } : { status: 404, message: "Unknown SMSID" };
}
