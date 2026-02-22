import { useState, ReactNode } from "react";
import { ChevronDown } from "lucide-react";

interface ExplainableCardProps {
  children: ReactNode;
  explanation: string;
  className?: string;
}

export function ExplainableCard({ children, explanation, className = "" }: ExplainableCardProps) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className={`cursor-pointer transition-all duration-200 hover:ring-1 hover:ring-primary/30 ${className}`}
      onClick={() => setOpen((v) => !v)}
    >
      {children}
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          open ? "max-h-24 opacity-100 mt-2" : "max-h-0 opacity-0"
        }`}
      >
        <div className="flex items-start gap-1.5 text-[10px] text-muted-foreground leading-relaxed border-t border-border/50 pt-2">
          <ChevronDown className="w-3 h-3 mt-0.5 shrink-0 text-primary/60" />
          <span>{explanation}</span>
        </div>
      </div>
    </div>
  );
}
