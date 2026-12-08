import { cn } from "@/lib/utils";

type VoryntisLogoProps = {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
};

const SIZE_MAP = {
  sm: { width: 26, height: 22, text: "text-lg", ml: "-ml-1" },
  md: { width: 38, height: 32, text: "text-3xl", ml: "-ml-1" },
  lg: { width: 52, height: 44, text: "text-[42px]", ml: "-ml-1.5" },
};

export function VoryntisMark({
  variant = "light",
  width = 32,
  height = 27,
  className,
}: {
  variant?: "light" | "dark";
  width?: number;
  height?: number;
  className?: string;
}) {
  const vFill = variant === "dark" ? "#FFFFFF" : "#0F172A";
  const cutoutFill = variant === "dark" ? "#0F172A" : "#FFFFFF";
  const chevronFill = variant === "dark" ? "#14B8A6" : "#0D9488";

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 64 54"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 6H23.5L34 35L44.5 6H56L39.5 48H28.5L12 6Z" fill={vFill} />
      <path d="M2 8L28 24L2 40V33.5L19 24L2 14.5V8Z" fill={cutoutFill} />
      <path d="M2 10L25 24L2 38L9.5 24L2 10Z" fill={chevronFill} />
    </svg>
  );
}

export function VoryntisLogo({
  variant = "light",
  size = "md",
  showWordmark = true,
  showTagline = false,
  className,
}: VoryntisLogoProps) {
  const s = SIZE_MAP[size];
  const ink = variant === "dark" ? "text-white" : "text-[#0F172A]";
  const taglineInk = variant === "dark" ? "text-[#14B8A6]" : "text-[#0D9488]";

  return (
    <span className={cn("inline-flex flex-col justify-center", className)}>
      <span className="inline-flex items-center">
        <VoryntisMark variant={variant} width={s.width} height={s.height} className="shrink-0" />
        {showWordmark ? (
          <span
            className={cn(
              "font-bold leading-none tracking-[-0.03em]",
              s.text,
              s.ml,
              ink,
            )}
          >
            oryntis
          </span>
        ) : null}
      </span>
      {showTagline ? (
        <span className={cn("mt-1 font-mono text-[10px] uppercase tracking-[0.16em]", taglineInk)}>
          The Future of Commerce Infrastructure
        </span>
      ) : null}
    </span>
  );
}
