import React, { useLayoutEffect, useRef, useState } from 'react';

// A row of choices with a marker that slides to the selected one
export default function Segmented({ label, options, value, onChange, className = '' }) {
  const listRef = useRef(null);
  const [marker, setMarker] = useState(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    const measure = () => {
      const active = list.querySelector('[aria-pressed="true"]');
      setMarker(active && { width: active.offsetWidth, transform: `translateX(${active.offsetLeft}px)` });
    };
    measure();
    // Sizes change when the window or the loaded font does
    const observer = new ResizeObserver(measure);
    [list, ...list.querySelectorAll('button')].forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [value]);

  return (
    <div ref={listRef} role="group" aria-label={label} className={`relative inline-flex rounded-xl bg-surface py-1 ${className}`}>
      {marker && (
        <span
          aria-hidden="true"
          style={marker}
          className="absolute inset-y-1 left-0 rounded-lg bg-white shadow-[0_1px_3px_rgba(20,23,31,0.14)] transition-[transform,width] duration-300 ease-settle"
        />
      )}
      {options.map(option => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`relative mx-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors duration-200 sm:px-4 ${option.value === value ? 'text-ink' : 'text-muted hover:text-ink'}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
