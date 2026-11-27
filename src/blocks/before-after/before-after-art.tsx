import type { SVGProps } from "react";

export function DuskDesertArt(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 800 520"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block"
      {...props}
    >
      <defs>
        {/* Sky gradient: warm glowing terracotta/peach dusk */}
        <linearGradient id="dusk-sky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f3be98" />
          <stop offset="55%" stopColor="#e7976e" />
          <stop offset="100%" stopColor="#cb6d45" />
        </linearGradient>

        {/* Ambient radial sun glow */}
        <radialGradient id="dusk-sun-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff2dc" stopOpacity="0.75" />
          <stop offset="45%" stopColor="#ffd8b3" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#e7976e" stopOpacity="0" />
        </radialGradient>

        {/* Dune gradients */}
        <linearGradient id="dusk-dune-back" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#c1633d" />
          <stop offset="100%" stopColor="#a74a26" />
        </linearGradient>

        <linearGradient id="dusk-dune-mid" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#a14421" />
          <stop offset="100%" stopColor="#873516" />
        </linearGradient>

        <linearGradient id="dusk-dune-front" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#772910" />
          <stop offset="100%" stopColor="#5a1d09" />
        </linearGradient>
      </defs>

      {/* Sky */}
      <rect width="800" height="520" fill="url(#dusk-sky)" />

      {/* Sun glow halo */}
      <circle cx="600" cy="190" r="140" fill="url(#dusk-sun-halo)" />

      {/* Sun disk */}
      <circle cx="585" cy="195" r="46" fill="#fff1dc" />

      {/* Distant mountain ridge */}
      <path
        d="M0 370 L190 310 L390 355 L580 300 L800 345 L800 520 L0 520 Z"
        fill="url(#dusk-dune-back)"
        opacity="0.8"
      />

      {/* Mid mountain dunes */}
      <path
        d="M0 405 L170 335 L375 390 L590 325 L800 370 L800 520 L0 520 Z"
        fill="url(#dusk-dune-mid)"
      />

      {/* Foreground desert dunes */}
      <path
        d="M0 455 L210 380 L440 435 L680 375 L800 400 L800 520 L0 520 Z"
        fill="url(#dusk-dune-front)"
      />
    </svg>
  );
}

export function NightDesertArt(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 800 520"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full block"
      {...props}
    >
      <defs>
        {/* Cool slate / twilight night sky gradient */}
        <linearGradient id="night-sky" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9aa7a3" />
          <stop offset="55%" stopColor="#81918d" />
          <stop offset="100%" stopColor="#677773" />
        </linearGradient>

        {/* Faint moon/orb glow */}
        <radialGradient id="night-orb-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e4ebe8" stopOpacity="0.45" />
          <stop offset="50%" stopColor="#c5d0cc" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#81918d" stopOpacity="0" />
        </radialGradient>

        {/* Slate mountain gradients */}
        <linearGradient id="night-dune-back" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#586763" />
          <stop offset="100%" stopColor="#4a5854" />
        </linearGradient>

        <linearGradient id="night-dune-mid" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#43524e" />
          <stop offset="100%" stopColor="#364340" />
        </linearGradient>

        <linearGradient id="night-dune-front" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2e3a37" />
          <stop offset="100%" stopColor="#212a28" />
        </linearGradient>
      </defs>

      {/* Sky */}
      <rect width="800" height="520" fill="url(#night-sky)" />

      {/* Pale orb halo */}
      <circle cx="600" cy="190" r="140" fill="url(#night-orb-halo)" />

      {/* Pale orb */}
      <circle cx="585" cy="195" r="46" fill="#e5ece9" />

      {/* Distant mountain ridge (identically matching coordinates) */}
      <path
        d="M0 370 L190 310 L390 355 L580 300 L800 345 L800 520 L0 520 Z"
        fill="url(#night-dune-back)"
        opacity="0.8"
      />

      {/* Mid mountain dunes (identically matching coordinates) */}
      <path
        d="M0 405 L170 335 L375 390 L590 325 L800 370 L800 520 L0 520 Z"
        fill="url(#night-dune-mid)"
      />

      {/* Foreground desert dunes (identically matching coordinates) */}
      <path
        d="M0 455 L210 380 L440 435 L680 375 L800 400 L800 520 L0 520 Z"
        fill="url(#night-dune-front)"
      />
    </svg>
  );
}
