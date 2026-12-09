"use client";
import { UserJwtDecode } from "@/shares/types/body";
import { useAuthStore } from "@/stores/useAuthStore";
import { Spin } from "antd";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import { useRouter } from "next/navigation";
import { authService } from "@/services/auth.service";
import { Suspense, useEffect } from "react";

function AuthCallbackHandler() {
    const router = useRouter();
    const setAuth = useAuthStore((s) => s.setAuth);

    useEffect(() => {
        let active = true;
        void (async () => {
            try {
                const response = await authService.refreshToken();
                const token = response.data?.data?.accessToken;
                if (typeof token !== "string") throw new Error("No access token");
                if (!active) return;
                const decoded = jwtDecode(token) as UserJwtDecode & { needSetPassword?: boolean };
                Cookies.set("accessToken", token, {
                    expires: new Date(decoded.exp * 1000), path: "/", sameSite: "strict"
                });
                setAuth({ accountId: decoded.sub, roleName: decoded.roleName }, token);
                if (decoded.needSetPassword === true) {
                    sessionStorage.setItem("first_login_setup", "true");
                    router.replace("/auth/updatePassword");
                } else {
                    sessionStorage.removeItem("first_login_setup");
                    router.replace(decoded.roleName === "STUDENT" ? "/student" : "/teacher/dashboard");
                }
            } catch {
                if (active) router.replace("/auth/login");
            }
        })();
        return () => { active = false; };
    }, [setAuth, router]);

    return (
        <div className="flex flex-col items-center">
            <Spin size="large" className="custom-spin" />
            <p className="mt-6 text-[var(--color-navy-deep)] font-bold tracking-wide animate-pulse uppercase">
                Đang kiểm tra thông tin tài khoản...
            </p>
        </div>
    );
}

export default function AuthCallbackPage() {
    return (
        <div className="h-screen w-screen flex items-center justify-center bg-white">
            <Suspense fallback={<Spin size="large" />}>
                <AuthCallbackHandler />
            </Suspense>
        </div>
    );
}