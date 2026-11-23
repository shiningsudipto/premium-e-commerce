import type { SVGProps } from "react";

export type ProductSvgName =
  | "weekender"
  | "tote"
  | "briefcase"
  | "wallet"
  | "card"
  | "belt"
  | "passport"
  | "sling"
  | "sleeve"
  | "watch"
  | "key"
  | "dopp"
  | "pouch"
  | "stitch";

export const PRODUCT_SVG_NAMES: ProductSvgName[] = [
  "weekender",
  "tote",
  "briefcase",
  "wallet",
  "card",
  "belt",
  "passport",
  "sling",
  "sleeve",
  "watch",
  "key",
  "dopp",
  "pouch",
  "stitch",
];

export function WeekenderSvg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M16 54c0-6 4-10 10-10h68c6 0 10 4 10 10v38c0 4-3 7-7 7H23c-4 0-7-3-7-7z" />
      <path d="M44 44c0-18 32-18 32 0" />
      <path d="M38 44v55M82 44v55" />
      <path d="M22 60h76" strokeDasharray="3 3" />
      <rect x="54" y="66" width="12" height="9" rx="1.5" />
    </svg>
  );
}

export function ToteSvg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M26 42h68l-7 58H33z" />
      <path d="M44 42c0-24 32-24 32 0" />
      <path d="M31 50h58M33 92h54" strokeDasharray="3 3" />
    </svg>
  );
}

export function BriefcaseSvg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="14" y="40" width="92" height="56" rx="5" />
      <path d="M48 40v-8a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v8" />
      <path d="M14 62h92" />
      <rect x="55" y="57" width="10" height="10" rx="1.5" />
      <path d="M19 45h82" strokeDasharray="3 3" />
    </svg>
  );
}

export function WalletSvg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="20" y="34" width="80" height="52" rx="4" />
      <path d="M60 34v52" />
      <rect x="25" y="39" width="70" height="42" rx="2" strokeDasharray="3 3" />
      <path d="M68 50h22M68 58h22M68 66h22" />
    </svg>
  );
}

export function CardSvg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="32" y="38" width="56" height="44" rx="4" />
      <path d="M32 52h56" />
      <path d="M36 42h48v36H36z" strokeDasharray="3 3" />
      <path d="M48 52c0-6 24-6 24 0" />
    </svg>
  );
}

export function BeltSvg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="6" y="56" width="108" height="16" rx="2" />
      <rect x="20" y="49" width="20" height="30" rx="4" />
      <path d="M30 49v30" />
      <circle cx="74" cy="64" r="1.6" />
      <circle cx="84" cy="64" r="1.6" />
      <circle cx="94" cy="64" r="1.6" />
      <path d="M44 59h66M44 69h66" strokeDasharray="3 3" />
    </svg>
  );
}

export function PassportSvg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="36" y="22" width="48" height="76" rx="4" />
      <circle cx="60" cy="54" r="11" />
      <path d="M49 54h22M60 43c5 6 5 16 0 22M60 43c-5 6-5 16 0 22" />
      <rect x="40" y="26" width="40" height="68" rx="2" strokeDasharray="3 3" />
    </svg>
  );
}

export function SlingSvg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M24 62c0-10 8-16 18-16h36c10 0 18 6 18 16v14c0 12-10 20-22 20H46c-12 0-22-8-22-20z" />
      <path d="M28 54C34 20 86 20 92 54" />
      <path d="M30 64h60" strokeDasharray="3 3" />
    </svg>
  );
}

export function SleeveSvg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="16" y="32" width="88" height="62" rx="6" />
      <path d="M16 46h88M98 46v-6" />
      <path d="M22 52h76v36H22z" strokeDasharray="3 3" />
    </svg>
  );
}

export function WatchSvg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="18" y="46" width="84" height="30" rx="15" />
      <path d="M33 46v30M87 46v30M60 76v10" />
      <path d="M40 61h40" strokeDasharray="3 3" />
    </svg>
  );
}

export function KeySvg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="40" y="34" width="40" height="52" rx="6" />
      <circle cx="60" cy="46" r="4" />
      <path d="M60 86v12" />
      <circle cx="60" cy="102" r="4" />
      <path d="M44 56h32" strokeDasharray="3 3" />
    </svg>
  );
}

export function DoppSvg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M20 50h80v38a6 6 0 0 1-6 6H26a6 6 0 0 1-6-6z" />
      <path d="M20 50c0-8 6-12 12-12h56c6 0 12 4 12 12M100 44l8-4" />
      <path d="M28 44h64" strokeDasharray="3 3" />
    </svg>
  );
}

export function PouchSvg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M28 44h64v40a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8z" />
      <path d="M28 52h64M92 48h6" />
      <path d="M34 58h52v28H34z" strokeDasharray="3 3" />
    </svg>
  );
}

export function StitchSvg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M4 78c30-14 82-14 112 0v30H4z" />
      <path d="M8 88c28-11 76-11 104 0" strokeDasharray="7 6" strokeWidth="2.5" />
      <path d="M70 20l22 48M72 23l-2-5" />
      <path d="M92 68c6 10-2 18-14 14" />
    </svg>
  );
}

export const PRODUCT_SVG_COMPONENTS: Record<ProductSvgName, (props: SVGProps<SVGSVGElement>) => React.JSX.Element> = {
  weekender: WeekenderSvg,
  tote: ToteSvg,
  briefcase: BriefcaseSvg,
  wallet: WalletSvg,
  card: CardSvg,
  belt: BeltSvg,
  passport: PassportSvg,
  sling: SlingSvg,
  sleeve: SleeveSvg,
  watch: WatchSvg,
  key: KeySvg,
  dopp: DoppSvg,
  pouch: PouchSvg,
  stitch: StitchSvg,
};

export interface ProductSvgProps extends SVGProps<SVGSVGElement> {
  name: ProductSvgName;
  flip?: boolean;
}

export function ProductSvg({ name, flip, className, ...rest }: ProductSvgProps) {
  const Component = PRODUCT_SVG_COMPONENTS[name];
  if (!Component) return null;
  return (
    <Component
      className={[flip && "ph__art--flip", className].filter(Boolean).join(" ")}
      aria-hidden="true"
      {...rest}
    />
  );
}

export default ProductSvg;
