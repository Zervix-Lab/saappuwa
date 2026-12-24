type WordmarkProps = { className?: string };

/** The "Saappuwa." wordmark: heavy, tight, with a turmeric dot. */
export function Wordmark({ className = "" }: WordmarkProps) {
  return (
    <span className={`wordmark font-extrabold leading-none tracking-[-0.055em] ${className}`}>
      Saappuwa<span className="text-turmeric">.</span>
    </span>
  );
}
