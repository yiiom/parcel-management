// 把錯誤變成「給使用者看的文字」。
// - 網路斷線時，瀏覽器會丟出 TypeError，這時顯示固定的中文提示
// - 後端回傳的錯誤，直接顯示後端給的訊息
// - 其他情況顯示備用文字 fallback
// networkMessage：想換掉預設的斷線提示時才需要填
export function errorText(
  error: unknown,
  fallback: string,
  networkMessage = "無法連線，請確認網路後再試。",
): string {
  if (error instanceof TypeError) return networkMessage;
  if (error instanceof Error) return error.message;
  return fallback;
}
