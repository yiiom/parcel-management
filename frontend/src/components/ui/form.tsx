// 表單用的小元件：欄位、錯誤／成功訊息、送出按鈕。
// 用法範例請看 app/login/page.tsx。
import type { ComponentProps } from "react";

// 一個「欄位名稱 + 輸入框」。
// label 是欄位名稱；其餘屬性（name、type、required…）原樣交給 <input>
export function Field({ label, ...inputProps }: { label: string } & ComponentProps<"input">) {
  return (
    <label className="block">
      {label}
      <input className="mt-1 w-full rounded border px-3 py-2" {...inputProps} />
    </label>
  );
}

// 顯示錯誤（紅字）與成功（綠字）訊息；沒有訊息就什麼都不顯示
export function FormMessage({ error, notice }: { error?: string; notice?: string }) {
  return (
    <>
      {error && <p role="alert" className="text-red-600">{error}</p>}
      {notice && <p role="status" className="text-teal-700">{notice}</p>}
    </>
  );
}

// 整排寬度的綠色送出按鈕；disabled 時變淡、不能按
export function SubmitButton({ children, ...buttonProps }: ComponentProps<"button">) {
  return (
    <button
      type="submit"
      className="w-full rounded bg-teal-700 px-4 py-2 text-white disabled:opacity-50"
      {...buttonProps}
    >
      {children}
    </button>
  );
}
