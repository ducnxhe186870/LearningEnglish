/**
 * Decorative atmosphere behind the app canvas: drifting aurora orbs, a faint
 * grid, a radial vignette, and a fine grain layer. Purely cosmetic and hidden
 * from assistive tech. Motion respects `prefers-reduced-motion` via globals.css.
 */
export function AmbientBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      {/* Drifting aurora orbs */}
      <div className="animate-aurora absolute -left-24 -top-32 size-[28rem] rounded-full bg-primary/25 blur-[110px]" />
      <div className="animate-aurora absolute -right-24 top-1/4 size-[26rem] rounded-full bg-accent/20 blur-[110px] [animation-delay:-8s]" />
      <div className="animate-aurora absolute bottom-0 left-1/3 size-[24rem] rounded-full bg-primary-light/20 blur-[100px] [animation-delay:-16s]" />
      <div className="animate-float absolute right-1/4 top-2/3 size-64 rounded-full bg-[oklch(0.6_0.2_320_/_18%)] blur-[90px] [animation-delay:-5s]" />

      {/* Faint grid */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage:
            "radial-gradient(ellipse 80% 60% at 50% 0%, #000 40%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 60% at 50% 0%, #000 40%, transparent 100%)",
        }}
      />

      {/* Radial vignette to focus the centre */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,var(--color-background)_100%)]" />

      {/* Fine film grain */}
      <div
        className="absolute inset-0 opacity-[0.025] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  );
}
