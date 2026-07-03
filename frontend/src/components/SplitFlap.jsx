import { useEffect, useState } from 'react';

// The app's signature visual: a departure-board / ticket-counter style
// split-flap readout. Used to display the person currently being served.
export default function SplitFlap({ text, size = 'lg' }) {
  const [displayText, setDisplayText] = useState(text);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    setDisplayText(text);
    setTick((t) => t + 1);
  }, [text]);

  const chars = (displayText || '\u2014').toUpperCase().split('');

  const sizes = {
    lg: 'w-10 h-14 text-3xl md:w-12 md:h-16 md:text-4xl',
    md: 'w-7 h-10 text-lg',
  };

  return (
    <div className="flex flex-wrap gap-1.5" key={tick}>
      {chars.map((ch, i) => (
        <div
          key={`${tick}-${i}`}
          className={`flap flap-animate ${sizes[size]} flex items-center justify-center rounded-md bg-ink text-amber shadow-[inset_0_-2px_0_rgba(0,0,0,0.4)] border border-black/30`}
          style={{ animationDelay: `${i * 35}ms` }}
        >
          {ch === ' ' ? '\u00A0' : ch}
        </div>
      ))}
    </div>
  );
}
