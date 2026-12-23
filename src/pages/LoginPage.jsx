import React, { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import logo from "../assets/logo/LOGO_Diichi.webp";
import { LogIn } from "lucide-react";
import {
  getAccessToken,
  setAccessToken,
  getSignOutReason,
} from "../auth/authStorage.js";
import { login } from "../services/authApi.js";

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (getAccessToken()) return <Navigate to="/" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const result = await login(email.trim(), password);
      if (result.userType !== "STUDENT") {
        throw new Error("Tài khoản này không phải tài khoản học sinh");
      }
      if (!result.accessToken) throw new Error("Máy chủ chưa trả access token");
      setAccessToken(result.accessToken);
      navigate(location.state?.from || "/", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="student-login grid min-h-screen place-items-center px-4 py-10">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md surface-card p-6 sm:p-8"
      >
        <img src={logo} alt="Di-Ichi" className="mx-auto h-20 w-32 object-contain" />
        <h1 className="mt-4 text-center text-3xl font-bold text-brand-ink">
          Đăng nhập học sinh
        </h1>
        {(location.state?.passwordChanged ||
          getSignOutReason() === "passwordChanged") && (
          <p
            role="status"
            className="mt-4 rounded-2xl bg-green-50 px-4 py-3 font-bold text-green-700"
          >
            Đã đổi mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.
          </p>
        )}
        <p className="mt-2 text-center text-balance text-muted">
          Vào lớp học trực tuyến bằng tài khoản Di-Ichi.
        </p>
        <label className="mt-6 block text-sm font-semibold text-slate-700">
          Email
          <input
            required
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-2 w-full rounded-xl border border-control px-4 py-3 text-base font-normal text-copy outline-none focus:border-brand-hover focus:ring-3 focus:ring-brand-focus"
          />
        </label>
        <label className="mt-4 block text-sm font-semibold text-slate-700">
          Mật khẩu
          <input
            required
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-2 w-full rounded-xl border border-control px-4 py-3 text-base font-normal text-copy outline-none focus:border-brand-hover focus:ring-3 focus:ring-brand-focus"
          />
        </label>
        {error ? (
          <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 font-bold text-red-600">
            {error}
          </p>
        ) : null}
        <button
          disabled={submitting}
          className="mt-6 flex w-full items-center justify-center gap-2 brand-primary py-3 text-base"
        >
          <LogIn className="h-5 w-5" />
          {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>
      </form>
    </main>
  );
}

export default LoginPage;
