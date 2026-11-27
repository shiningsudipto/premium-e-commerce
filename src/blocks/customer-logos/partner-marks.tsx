import type { ReactNode, SVGProps } from "react";

/**
 * Six partner marks and logotypes calibrated to share identical optical visual weight.
 * Designed with a consistent 32px height, 140px width viewBox, 2px stroke geometry,
 * and scalable vector paths rendered in currentColor to inherit theme palette.
 */

export function AtelierNordLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 140 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-7 sm:h-8 w-auto text-current"
      aria-hidden="true"
      {...props}
    >
      {/* Geometric diamond compass mark */}
      <rect x="2" y="5" width="22" height="22" rx="4" transform="rotate(45 13 16)" stroke="currentColor" strokeWidth="2" />
      <circle cx="13" cy="16" r="3" fill="currentColor" />
      {/* Brand logotype */}
      <text
        x="34"
        y="21"
        fill="currentColor"
        fontFamily="var(--font-sans, system-ui, sans-serif)"
        fontSize="13"
        fontWeight="700"
        letterSpacing="0.12em"
      >
        ATELIER
      </text>
    </svg>
  );
}

export function KromatikLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 140 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-7 sm:h-8 w-auto text-current"
      aria-hidden="true"
      {...props}
    >
      {/* Hexagonal prism mark */}
      <path
        d="M13 5 L23 11 L23 21 L13 27 L3 21 L3 11 Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M13 5 L13 27 M3 11 L23 21 M3 21 L23 11" stroke="currentColor" strokeWidth="1.2" opacity="0.6" />
      {/* Brand logotype */}
      <text
        x="32"
        y="21"
        fill="currentColor"
        fontFamily="var(--font-sans, system-ui, sans-serif)"
        fontSize="13"
        fontWeight="700"
        letterSpacing="0.1em"
      >
        KROMATIK
      </text>
    </svg>
  );
}

export function VanguardLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 140 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-7 sm:h-8 w-auto text-current"
      aria-hidden="true"
      {...props}
    >
      {/* Interlocking chevron mark */}
      <path d="M3 8 L13 24 L23 8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 8 L13 16 L18 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
      {/* Brand logotype */}
      <text
        x="32"
        y="21"
        fill="currentColor"
        fontFamily="var(--font-sans, system-ui, sans-serif)"
        fontSize="13"
        fontWeight="700"
        letterSpacing="0.11em"
      >
        VANGUARD
      </text>
    </svg>
  );
}

export function SolsticeLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 140 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-7 sm:h-8 w-auto text-current"
      aria-hidden="true"
      {...props}
    >
      {/* Crescent solar halo */}
      <circle cx="13" cy="16" r="9.5" stroke="currentColor" strokeWidth="2" />
      <path d="M13 6.5 A 9.5 9.5 0 0 1 22.5 16 A 9.5 9.5 0 0 1 13 25.5" fill="currentColor" opacity="0.25" />
      <circle cx="13" cy="16" r="4.5" fill="currentColor" />
      {/* Brand logotype */}
      <text
        x="32"
        y="21"
        fill="currentColor"
        fontFamily="var(--font-sans, system-ui, sans-serif)"
        fontSize="13"
        fontWeight="700"
        letterSpacing="0.11em"
      >
        SOLSTICE
      </text>
    </svg>
  );
}

export function LuminaLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 140 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-7 sm:h-8 w-auto text-current"
      aria-hidden="true"
      {...props}
    >
      {/* 4-point radiant starburst */}
      <path
        d="M13 4 Q13 16 25 16 Q13 16 13 28 Q13 16 1 16 Q13 16 13 4 Z"
        fill="currentColor"
      />
      {/* Brand logotype */}
      <text
        x="33"
        y="21"
        fill="currentColor"
        fontFamily="var(--font-sans, system-ui, sans-serif)"
        fontSize="13"
        fontWeight="700"
        letterSpacing="0.13em"
      >
        LUMINA
      </text>
    </svg>
  );
}

export function MeridianLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 140 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-7 sm:h-8 w-auto text-current"
      aria-hidden="true"
      {...props}
    >
      {/* Intersecting orbital circles */}
      <ellipse cx="13" cy="16" rx="10" ry="5.5" stroke="currentColor" strokeWidth="1.8" transform="rotate(-25 13 16)" />
      <ellipse cx="13" cy="16" rx="10" ry="5.5" stroke="currentColor" strokeWidth="1.8" transform="rotate(25 13 16)" />
      <circle cx="13" cy="16" r="2.5" fill="currentColor" />
      {/* Brand logotype */}
      <text
        x="33"
        y="21"
        fill="currentColor"
        fontFamily="var(--font-sans, system-ui, sans-serif)"
        fontSize="13"
        fontWeight="700"
        letterSpacing="0.12em"
      >
        MERIDIAN
      </text>
    </svg>
  );
}

export type PartnerMarkItem = {
  id: string;
  name: string;
  component?: (props: SVGProps<SVGSVGElement>) => ReactNode;
  imageUrl?: string;
  href?: string;
};

/**
 * Exactly six partner marks sharing unified optical weight.
 */
export const DEFAULT_PARTNER_MARKS: PartnerMarkItem[] = [
  { id: "atelier-nord", name: "Atelier Nord", component: AtelierNordLogo },
  { id: "kromatik", name: "Kromatik", component: KromatikLogo },
  { id: "vanguard", name: "Vanguard Studio", component: VanguardLogo },
  { id: "solstice", name: "Solstice Goods", component: SolsticeLogo },
  { id: "lumina", name: "Lumina Craft", component: LuminaLogo },
  { id: "meridian", name: "Meridian Atelier", component: MeridianLogo },
];
