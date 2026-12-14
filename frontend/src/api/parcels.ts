import { ApiError, sendRequest } from "@/api/http";
import { type Page } from "@/api/invitations";
import type { Occupancy, OccupancyPage } from "@/api/occupancies";

export type ParcelStatus =
  | "pending"
  | "picked_up"
  | "exception"
  | "returned";

// 只列出一般包裹 API 允許回傳的欄位，不包含取件碼、密文或雜湊。
export type Parcel = {
  id: number;
  building_id: number;
  unit_id: number;
  unit_label: string;
  occupancy_id: number;
  recipient_name: string;
  courier: string | null;
  tracking_number: string | null;
  storage_location: string | null;
  note: string | null;
  status: ParcelStatus;
  created_by: number;
  created_at: string;
  updated_at: string;
  active_verification_id: number | null;
  picked_up_at: string | null;
  exception_reason: string | null;
  exception_reported_by: number | null;
  exception_reported_at: string | null;
  resolution_note: string | null;
  resolved_by: number | null;
  resolved_at: string | null;
};

export type ParcelInput = {
  occupancy_id: number;
  recipient_name: string;
  courier: string | null;
  tracking_number: string | null;
  storage_location: string | null;
  note: string | null;
};

export type ParcelUpdate = Partial<ParcelInput>;

export type ParcelFilters = {
  building_id?: number;
  unit_id?: number;
  occupancy_id?: number;
  status?: ParcelStatus;
  keyword?: string;
};

export function getParcels(
  filters: ParcelFilters = {},
  page = 1,
): Promise<Page<Parcel>> {
  const query = new URLSearchParams({
    page: String(page),
    page_size: "20",
  });

  if (filters.building_id !== undefined) {
    query.set("building_id", String(filters.building_id));
  }
  if (filters.unit_id !== undefined) {
    query.set("unit_id", String(filters.unit_id));
  }
  if (filters.occupancy_id !== undefined) {
    query.set("occupancy_id", String(filters.occupancy_id));
  }
  if (filters.status) query.set("status", filters.status);
  if (filters.keyword) query.set("keyword", filters.keyword);

  return sendRequest(`/parcels?${query}`);
}

export function getParcel(parcelId: number): Promise<Parcel> {
  return sendRequest(`/parcels/${parcelId}`);
}

export function createParcel(
  data: ParcelInput,
  duplicateConfirmed = false,
): Promise<Parcel> {
  // 明確列出白名單，不接受前端設定狀態、登記人、時間或取件碼。
  return sendRequest("/parcels", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      occupancy_id: data.occupancy_id,
      recipient_name: data.recipient_name,
      courier: data.courier,
      tracking_number: data.tracking_number,
      storage_location: data.storage_location,
      note: data.note,
      duplicate_confirmed: duplicateConfirmed,
    }),
  });
}

export function updateParcel(
  parcelId: number,
  changes: ParcelUpdate,
): Promise<Parcel> {
  if (Object.keys(changes).length === 0) {
    throw new ApiError(
      422,
      "NO_CHANGES",
      "沒有變更資料，未送出更正。",
    );
  }

  return sendRequest(`/parcels/${parcelId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(changes),
  });
}

export function getParcelOccupancies(
  unitId: number,
  page = 1,
): Promise<OccupancyPage> {
  return sendRequest(
    `/units/${unitId}/occupancies?page=${page}&page_size=20`,
  );
}

// 更正前查明原入住是否已結束。
// 原入住可能位於歷史分頁，不能只查看第一頁。
export async function getSourceOccupancy(
  parcel: Parcel,
): Promise<Occupancy> {
  let page = 1;
  let pages = 1;

  do {
    const result = await getParcelOccupancies(parcel.unit_id, page);

    const source = result.items.find(
      (item) => item.id === parcel.occupancy_id,
    );
    if (source) return source;

    pages = Math.max(1, Math.ceil(result.total / result.page_size));
    page += 1;
  } while (page <= pages);

  throw new ApiError(
    404,
    "OCCUPANCY_NOT_FOUND",
    "找不到原入住紀錄，請關閉表單後重新查詢包裹。",
  );
}
