"use client"; // 這頁有表單和按鈕，需要在瀏覽器執行
import { useEffect, useState, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ResidentSteps from "@/components/ui/resident-steps";
import { roleHome } from "@/api/navigation";
import { loginUser, logoutUser, getCurrentUser, type CurrentUser } from "@/api/auth";

// 把錯誤變成給使用者看的文字
function errorText(error: unknown, fallback: string) {
  if (error instanceof TypeError) return "無法連線，請確認網路後再試。";
  if (error instanceof Error) return error.message;
  return fallback;
}

export default function LoginPage() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null); // 目前登入的人，沒登入是 null
  const [checking, setChecking] = useState(true); // 正在確認有沒有登入
  const [busy, setBusy] = useState(false); // 正在登入或登出
  const [error, setError] = useState(""); // 錯誤訊息
  const [notice, setNotice] = useState(""); // 成功訊息

  // 頁面一打開，先問後端「我登入了嗎？」，已登入就直接跳到首頁
  useEffect(() => {
    getCurrentUser()
      .then((me) => {
        setUser(me);
        if (me) router.replace(roleHome(me.role));
      })
      .catch(() => setError("無法確認登入狀態，請確認連線後重新整理。"))
      .finally(() => setChecking(false));
  }, [router]);

  // 按下「登入」
  async function handleLogin(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); // 不要讓瀏覽器自己重新整理頁面
    if (busy || checking) return;

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));

    setBusy(true);
    setError("");
    setNotice("");
    try {
      const length = Array.from(password).length; // 用 Array.from 才能正確算到表情符號
      if (length < 8 || length > 128) throw new Error("密碼須為 8～128 個字元。");

      await loginUser({ email, password });
      const me = await getCurrentUser(); // 再問一次，確認瀏覽器真的有存到 Cookie
      if (!me) throw new Error("無法確認登入，請確認瀏覽器允許 Cookie 後再試。");

      setUser(me);
      setNotice("登入成功。");
      router.replace(roleHome(me.role));
    } catch (e) {
      setError(errorText(e, "登入失敗，請稍後再試。"));
    } finally {
      setBusy(false);
    }
  }

  // 按下「登出」
  async function handleLogout() {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await logoutUser();
      setUser(null);
      setNotice("已登出。");
    } catch (e) {
      setError(errorText(e, "登出失敗，請稍後再試。"));
    } finally {
      setBusy(false);
    }
  }

  const inputClass = "mt-1 w-full rounded border px-3 py-2";

  return (
    <main className="mx-auto w-full max-w-md p-8">
      <h1 className="text-2xl font-bold">登入</h1>

      <details className="onboarding-login-help" open>
        <summary>第一次使用？查看住戶加入流程</summary>
        <ResidentSteps current={2} />
        <p className="muted">使用剛建立的帳號登入，接著使用邀請碼加入戶別。</p>
      </details>

      {checking && <p role="status" className="mt-4">正在確認登入狀態…</p>}

      {/* 已登入：顯示是誰，並提供登出 */}
      {user && (
        <div className="mt-4">
          <p role="status" className="text-teal-700">
            目前已登入：{user.name}（{user.email}）
          </p>
          <button
            type="button"
            onClick={handleLogout}
            disabled={busy}
            className="mt-4 rounded border px-4 py-2 disabled:opacity-50"
          >
            {busy ? "登出中…" : "登出"}
          </button>
        </div>
      )}

      <form className="mt-6 space-y-4" onSubmit={handleLogin}>
        <label className="block">
          Email
          <input className={inputClass} name="email" type="email" autoComplete="username" maxLength={255} required />
        </label>
        <label className="block">
          密碼
          <input className={inputClass} name="password" type="password" autoComplete="current-password" required />
        </label>

        {error && <p role="alert" className="text-red-600">{error}</p>}
        {notice && <p role="status" className="text-teal-700">{notice}</p>}

        <button
          type="submit"
          disabled={busy || checking}
          className="w-full rounded bg-teal-700 px-4 py-2 text-white disabled:opacity-50"
        >
          {busy ? "處理中…" : "登入"}
        </button>
      </form>

      <p className="mt-4">
        <Link href="/register" className="text-teal-700 underline">還沒有帳號？註冊住戶</Link>
      </p>
    </main>
  );
}
