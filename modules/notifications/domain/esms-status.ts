export type EsmsCallbackStatusCode = "1" | "2" | "4" | "5" | "7";

export function isFinalEsmsCallback(code: EsmsCallbackStatusCode) {
  return code === "4" || code === "5";
}

export function shouldIgnoreEsmsProgressCallback(existingStatus: string | null, incomingCode: EsmsCallbackStatusCode) {
  const existingCode = existingStatus?.match(/^([12457]) \|/)?.[1];
  return (existingCode === "4" || existingCode === "5") && !isFinalEsmsCallback(incomingCode);
}
