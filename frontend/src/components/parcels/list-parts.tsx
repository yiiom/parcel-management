"use client";

import { useCallback, useEffect, useState } from "react";
import { getParcels, type Parcel, type ParcelStatus } from "@/api/parcels";
import { Query, formatTime } from "@/components/invitations/shared";
import { ParcelSummary, ParcelBadge, parcelStatusNames } from "./view";

const dashboardStatuses: ParcelStatus[] = ["pending", "picked_up", "exception"];

export function ResidentPendingCount() {
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    void getParcels({ status: "pending" }, 1).then(
      (result) => { if (active) setTotal(result.total); },
      () => { if (active) setTotal(null); },
    );
    return () => { active = false; };
  }, []);

  return total === null ? null : <span className="badge resident-pending-count">{total}</span>;
}

export function ManagerTotals({ revision, onSelect }: { revision: number; onSelect: (status: ParcelStatus) => void }) {
  const load = useCallback(async () => Promise.all(
    dashboardStatuses.map(async (status) => ({ status, total: (await getParcels({ status }, 1)).total })),
  ), []);
  return <Query key={revision} load={load}>{(totals) => (
    <section className="manager-totals" aria-label="全棟包裹統計">
      {totals.map(({ status, total }) => <button type="button" className="manager-total" key={status} onClick={() => onSelect(status)}>
        <span>{parcelStatusNames[status]}</span><strong>{total}<small> 件包裹</small></strong>
      </button>)}
    </section>
  )}</Query>;
}

// 管理員的包裹表格（電腦版）
export function ManagerParcelTable({ parcels, onOpen }: { parcels: Parcel[]; onOpen: (id: number) => void }) {
  return (
    <div className="manager-table-scroll">
              <table className="manager-parcel-table parcels-table">
                <caption className="sr-only">包裹列表，依登記時間由新到舊排列</caption>
                <thead><tr><th scope="col">收件人／戶別</th><th scope="col">物流／單號</th><th scope="col">登記時間</th><th scope="col">狀態</th><th scope="col">操作</th></tr></thead>
                <tbody>{parcels.map((parcel) => <tr key={parcel.id}>
                  <td><strong>{parcel.recipient_name}</strong><small>{parcel.unit_label} · 包裹 #{parcel.id}</small></td>
                  <td>{parcel.courier || "未填物流公司"}<small>{parcel.tracking_number || "未填單號"}</small></td>
                  <td>{formatTime(parcel.created_at)}</td>
                  <td><ParcelBadge status={parcel.status} />{parcel.status === "pending" && parcel.active_verification_id !== null && <small>等待住戶確認</small>}</td>
                  <td><button className="button button-quiet" type="button" aria-label={`查看包裹 #${parcel.id} 詳情`} onClick={() => onOpen(parcel.id)}>查看</button></td>
                </tr>)}</tbody>
              </table>
            </div>
  );
}

// 一筆包裹的卡片（手機版管理員、住戶都用）
export function ParcelCard({ parcel, manager, onOpen }: { parcel: Parcel; manager: boolean; onOpen: (id: number) => void }) {
  return (
    <article className="panel">

                {manager ? <ParcelSummary parcel={parcel} /> : <div className="resident-parcel-info">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2>{parcel.recipient_name}</h2>
                    <ParcelBadge status={parcel.status} />
                  </div>
                  <p>{parcel.courier || "未填物流公司"} · {parcel.tracking_number || "未填單號"}</p>
                  <p className="muted">登記時間 {formatTime(parcel.created_at)}</p>
                  {parcel.status === "pending" && parcel.active_verification_id !== null && <p className="muted">等待住戶確認</p>}
                </div>}
                <div className="actions">
                  <button
                    type="button"
                    className="button"
                    onClick={() => onOpen(parcel.id)}
                  >
                    查看詳情
                  </button>
                </div>
    </article>
  );
}
