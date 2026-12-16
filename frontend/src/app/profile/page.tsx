"use client"; // 這頁有表單，需要在瀏覽器執行
import { useState, type SubmitEvent } from "react";
import Link from "next/link";
import { errorText } from "@/lib/error-text";
import { Field, FormMessage, SubmitButton } from "@/components/ui/form";
import { useAccount } from "@/components/app-frame";
import { updateMyProfile } from "@/api/auth";

export default function ProfilePage() {
  const { account, refreshAccount } = useAccount();
  const [name, setName] = useState(account.user.name);
  const [phone, setPhone] = useState(account.user.phone);
  const [saving, setSaving] = useState(false); // 正在儲存
  const [loginExpired, setLoginExpired] = useState(false); // 登入已失效
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // 打字時，把上一次的提示清掉
  function onType(setter: (value: string) => void) {
    return (event: { target: { value: string } }) => {
      setter(event.target.value);
      setError("");
      setNotice("");
    };
  }

  async function handleSave(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setError("");
    setNotice("");

    // 跟後端一樣，先去掉頭尾空白再檢查長度
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const nameLength = Array.from(cleanName).length; // 用 Array.from 才能正確算到每個中文字
    const phoneLength = Array.from(cleanPhone).length;

    if (nameLength < 1 || nameLength > 100) {
      setError("姓名須為 1～100 個字元，不能只有空白。");
      return;
    }
    if (phoneLength < 8 || phoneLength > 20) {
      setError("聯絡電話須為 8～20 個字元。");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateMyProfile({ name: cleanName, phone: cleanPhone });

      if (!updated) {
        // 回傳空值代表登入已失效，收起表單，改顯示登入連結
        setLoginExpired(true);
        setError("登入已失效，請重新登入。");
        return;
      }

      // 用後端實際存下來的資料更新畫面
      refreshAccount();
      setName(updated.name);
      setPhone(updated.phone);
      setNotice("個人資料已更新。");
    } catch (e) {
      setError(errorText(e, "修改失敗，請稍後再試。")); // 失敗時保留輸入，方便再試
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-md p-8">
      <div className="mt-4">
        <FormMessage error={error} notice={notice} />
      </div>

      {loginExpired ? (
        <div className="mt-4 space-y-3">
          <p>請先登入後再查看個人資料。</p>
          <Link href="/login" className="text-teal-700 underline">前往登入</Link>
        </div>
      ) : (
        <form className="mt-6 space-y-4" onSubmit={handleSave}>
          {/* Email 只顯示，不能修改 */}
          <div>
            <p className="font-medium">Email（不可修改）</p>
            <p className="break-words">{account.user.email}</p>
          </div>

          {/* 儲存期間整組欄位停用，避免輸入被回應蓋掉 */}
          <fieldset disabled={saving} className="space-y-4">
            <Field label="姓名（1～100 個字元）" name="name" autoComplete="name" required value={name} onChange={onType(setName)} />
            <Field label="聯絡電話（8～20 個字元）" name="phone" type="tel" autoComplete="tel" required value={phone} onChange={onType(setPhone)} />
            <SubmitButton disabled={saving}>{saving ? "儲存中…" : "儲存修改"}</SubmitButton>
          </fieldset>
        </form>
      )}
    </main>
  );
}
