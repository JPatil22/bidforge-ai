import React, { useEffect, useRef, useState } from 'react';

// Fades its content up the first time it scrolls into view. The delay must have a .wait-* class in index.css.
export default function Reveal({ delay = 0, className = '', children }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setShown(true);
      observer.disconnect();
    }, { rootMargin: '0px 0px -10% 0px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`reveal wait-${delay} ${shown ? 'is-shown' : ''} ${className}`}>
      {children}
    </div>
  );
}
