
- Dashboard sections are switched via the `?secao=` URL param in src/pages/Index.tsx (sidebar Sheet menu); keeps each area on its own screen without new routes.

- Reuse the cycle panel with an optional product configuration; keep UniTV defaults unchanged to preserve its behavior.
- Xprime uses separate recharge and sale tables with a per-user locked, idempotent RPC; never write Xprime sales into UniTV cycles.
- Xprime monthly profit derives from its dated sale ledger, including manual quantity adjustments, so closing a cycle does not lose monthly sales.

- The cycle Button variant preserves existing control classes without default styles so both product cards retain the same visual layout.
