import type { SVGProps } from "react";

export function T3Wordmark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 120 60" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 6H24V27L46 6H64L40 30L66 54H48L24 33V54H8Z" fill="currentColor" />
      <path d="M92 6C78.2 6 67 16.8 67 30C67 43.2 78.2 54 92 54C105.8 54 117 43.2 117 30C117 16.8 105.8 6 92 6ZM92 17C99.7 17 106 22.8 106 30C106 37.2 99.7 43 92 43C84.3 43 78 37.2 78 30C78 22.8 84.3 17 92 17Z" fill="currentColor" fillRule="evenodd" />
      <path d="M99 39L116 56H104L92 44Z" fill="currentColor" />
    </svg>
  );
}
