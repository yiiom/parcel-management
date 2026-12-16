import { ApiError } from "@/api/http";
import type { Parcel, ParcelInput, ParcelUpdate } from "@/api/parcels";
import type { ParcelTarget } from "./occupancy-picker";

// 表單裡每個欄位目前輸入的文字
export type Draft = {
  recipient_name: string;
  courier: string;
  tracking_number: string;
  storage_location: string;
  note: string;
};

// 檢查表單內容，並轉成要送給後端的資料；不合格就丟出 ApiError（不會送出）
export function buildInput(draft: Draft, target: ParcelTarget | null): ParcelInput {
  if (!target) {
    throw new ApiError(422, "TARGET_REQUIRED", "請選擇有效入住。");
  }

  const recipient = draft.recipient_name.trim();

  if (!recipient || Array.from(recipient).length > 100) {
    throw new ApiError(422, "RECIPIENT_FORMAT", "收件人姓名須為 1～100 個字元。");
  }

  for (const key of ["courier", "tracking_number", "storage_location"] as const) {
    if (Array.from(draft[key].trim()).length > 100) {
      throw new ApiError(422, "TEXT_TOO_LONG", "物流公司、單號及存放位置各限 100 個字元。");
    }
  }

  const optional = (value: string) => value.trim() || null;

  return {
    occupancy_id: target.occupancy.id,
    recipient_name: recipient,
    courier: optional(draft.courier),
    tracking_number: optional(draft.tracking_number),
    storage_location: optional(draft.storage_location),
    // 備註保留使用者輸入的空白與換行；清空時傳 null。
    note: draft.note === "" ? null : draft.note,
  };
}

// 修改包裹時，只挑出真的有變動的欄位送給後端
export function changedFields(input: ParcelInput, original: Parcel | null): ParcelUpdate {
  if (!original) return input;

  const changes: ParcelUpdate = {};

  if (input.occupancy_id !== original.occupancy_id) {
    changes.occupancy_id = input.occupancy_id;
  }
  if (input.recipient_name !== original.recipient_name) {
    changes.recipient_name = input.recipient_name;
  }

  for (const key of ["courier", "tracking_number", "storage_location", "note"] as const) {
    // 避免僅因 null／空字串的表示方式不同而觸發更正與取消驗證。
    if ((input[key] ?? "") !== (original[key] ?? "")) {
      changes[key] = input[key];
    }
  }

  return changes;
}
