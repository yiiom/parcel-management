// 呼叫後端的共用程式。整個前端只用一種錯誤（ApiError）、一套提示文字。
import type { Parcel } from "@/api/parcels";

export class ApiError extends Error {
  constructor(
    public status: number, // HTTP 狀態碼；0 代表沒有成功拿到回應
    public code: string, // 錯誤代號，用來分辨是哪一種問題
    message: string, // 給使用者看的文字
    public retryAfterSeconds: number | null = null, // 要等幾秒才能再試
    public existingParcels: Parcel[] = [], // 包裹可能重複時，已經存在的包裹
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// 把任何錯誤都轉成 ApiError，畫面只需要處理一種
export function toApiError(cause: unknown): ApiError {
  if (cause instanceof ApiError) return cause;
  return new ApiError(0, "NETWORK_ERROR", "連線中斷或逾時，尚無法確認操作結果。請重新查詢目前資料。");
}

export async function sendRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  // 第 1 步：找出後端網址
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (baseUrl === undefined) {
    throw new ApiError(0, "CONFIG_ERROR", "系統連線設定不完整。");
  }

  // 第 2 步：最多等 30 秒。如果呼叫的人也能取消（例如離開頁面），兩種都有效
  const timeout = AbortSignal.timeout(30_000);
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;

  // 第 3 步：送出請求
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api${path}`, {
      ...init,
      credentials: "include", // 帶上登入 Cookie
      cache: "no-store", // 每次都拿最新資料
      signal,
    });
  } catch (cause) {
    if (init.signal?.aborted) throw cause; // 是自己取消的，不算錯誤
    throw toApiError(cause);
  }

  // 第 4 步：讀出回應內容；讀不出來就當作 null
  const body = await response.json().catch(() => null);

  // 第 5 步：後端說失敗
  if (!response.ok) {
    const seconds = Number(response.headers.get("Retry-After"));
    throw new ApiError(
      response.status,
      body?.code ?? "REQUEST_FAILED",
      body?.message ?? "操作未完成，請稍後再試。",
      seconds > 0 ? seconds : null,
      body?.existing_parcels ?? [],
    );
  }

  // 第 6 步：成功但讀不到內容。寫入可能已完成，所以不自動重送
  if (body === null) {
    throw new ApiError(0, "INVALID_RESPONSE", "無法讀取伺服器回應，請重新查詢目前資料。");
  }

  return body;
}
