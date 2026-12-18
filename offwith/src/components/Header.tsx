"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const showBackButton = pathname !== "/";

  return (
    <header className="sticky top-0 z-30 w-full border-b border-[#320C35]/20 bg-[#FAFAFA]">
      <div className="relative mx-auto flex w-full max-w-[430px] items-center justify-center px-5 py-4">
        {showBackButton && (
          <button
            type="button"
            onClick={() => router.push("/")}
            className="absolute left-5 inline-flex items-center justify-center p-1 text-2xl transition hover:opacity-70"
            aria-label="입력 페이지로 돌아가기"
          >
            <i
              className="fa-solid fa-circle-arrow-left"
              style={{ color: "rgb(50, 12, 53)" }}
            />
          </button>
        )}

        <Link href="/" className="flex items-center justify-center gap-2.5">
          <span className="inline-flex items-center justify-center rounded-full bg-[#320C35] px-4 py-1.5 text-sm font-bold tracking-wider text-[#F2EEBF]">
            OFFWITH
          </span>
          <span className="text-xl font-extrabold tracking-tight text-[#320C35]">
            오프위드
          </span>
        </Link>
      </div>
    </header>
  );
}