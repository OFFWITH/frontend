import Link from "next/link";

export default function Header() {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-[#320C35]/20 bg-[#FAFAFA]">
      <div className="flex w-full items-center justify-center px-5 py-4">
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