export function Icon({ name, size = 24, className = '', title }) {
  return (
    <svg
      width={size}
      height={size}
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : 'true'}
      focusable="false"
    >
      <use href={'#i-' + name} />
    </svg>
  );
}

export function IconSprite() {
  return (
    <svg
      width="0"
      height="0"
      style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <symbol id="i-flower" viewBox="0 0 48 48">
          <g fill="currentColor">
            <ellipse cx="24" cy="11" rx="6.5" ry="9.5" />
            <ellipse cx="24" cy="37" rx="6.5" ry="9.5" />
            <ellipse cx="11" cy="24" rx="9.5" ry="6.5" />
            <ellipse cx="37" cy="24" rx="9.5" ry="6.5" />
            <ellipse cx="14.8" cy="14.8" rx="6.5" ry="9" transform="rotate(-45 14.8 14.8)" opacity=".7" />
            <ellipse cx="33.2" cy="33.2" rx="6.5" ry="9" transform="rotate(-45 33.2 33.2)" opacity=".7" />
            <ellipse cx="33.2" cy="14.8" rx="9" ry="6.5" transform="rotate(-45 33.2 14.8)" opacity=".7" />
            <ellipse cx="14.8" cy="33.2" rx="9" ry="6.5" transform="rotate(-45 14.8 33.2)" opacity=".7" />
          </g>
          <circle cx="24" cy="24" r="5.5" fill="#F4D58D" />
        </symbol>
        <symbol id="i-today" viewBox="0 0 24 24">
          <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" d="M12 3.5c3.6 4.2 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 1.9-5.8 5.5-10z" />
        </symbol>
        <symbol id="i-cal" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3.5" y="5" width="17" height="15" rx="3" />
            <path d="M8 3v4M16 3v4M3.5 10h17" />
          </g>
        </symbol>
        <symbol id="i-chart" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 20V11M12 20V5M19 20v-6" />
          </g>
        </symbol>
        <symbol id="i-left" viewBox="0 0 24 24">
          <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M14.5 5l-7 7 7 7" />
        </symbol>
        <symbol id="i-right" viewBox="0 0 24 24">
          <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M9.5 5l7 7-7 7" />
        </symbol>
        <symbol id="i-x" viewBox="0 0 24 24">
          <path fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
        </symbol>
        <symbol id="i-back" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 5H9l-6 7 6 7h12z" />
            <path d="M13 9.5l5 5M18 9.5l-5 5" />
          </g>
        </symbol>
        <symbol id="i-chat" viewBox="0 0 24 24">
          <path fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5z" />
        </symbol>
        <symbol id="i-vault" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="10.5" width="16" height="10" rx="2.5" />
            <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
            <circle cx="12" cy="15.5" r="1.3" />
          </g>
        </symbol>
        <symbol id="i-case" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 3.5h9l3.5 3.5v13.5H6z" />
            <path d="M14.5 3.5V7.5h4M9 12h6.5M9 15.5h6.5" />
          </g>
        </symbol>
        <symbol id="i-pin" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
            <circle cx="12" cy="10" r="2.3" />
          </g>
        </symbol>
        <symbol id="i-clock" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7.5V12l3 2" />
          </g>
        </symbol>
        <symbol id="i-alert" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3.5l9 16H3z" />
            <path d="M12 10v4.5M12 17.2v.1" />
          </g>
        </symbol>
        <symbol id="i-phone" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
            <path d="M10 5.5h4M11 18.5h2" />
          </g>
        </symbol>
        <symbol id="i-globe" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M3.5 12h17M12 3.5c2.5 2.4 3.8 5.3 3.8 8.5s-1.3 6.1-3.8 8.5c-2.5-2.4-3.8-5.3-3.8-8.5S9.5 5.9 12 3.5z" />
          </g>
        </symbol>
        <symbol id="i-text" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 6h16M12 6v13M8 19h8" />
          </g>
        </symbol>
        <symbol id="i-download" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5M4 19.5h16" />
          </g>
        </symbol>
        <symbol id="i-wifi-off" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 4l18 18M8.5 8.5A11.5 11.5 0 0 1 21 9.5M3 9.5a11.5 11.5 0 0 1 2.8-1.6M6.5 13a7 7 0 0 1 7.2-.7M9.5 16.5a3.2 3.2 0 0 1 5 0" />
            <circle cx="12" cy="20" r="1" fill="currentColor" stroke="none" />
          </g>
        </symbol>
        <symbol id="i-check" viewBox="0 0 24 24">
          <path fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.5l5 5 10-11" />
        </symbol>
        <symbol id="i-send" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 3L10 14M21 3l-6.5 18-4.5-7-7-4.5z" />
          </g>
        </symbol>
        <symbol id="i-map" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 4l-5 2v14l5-2 6 2 5-2V4l-5 2-6-2zM9 4v14M15 6v14" />
          </g>
        </symbol>
        <symbol id="i-list" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6h11M9 12h11M9 18h11" />
            <circle cx="4.5" cy="6" r=".9" fill="currentColor" />
            <circle cx="4.5" cy="12" r=".9" fill="currentColor" />
            <circle cx="4.5" cy="18" r=".9" fill="currentColor" />
          </g>
        </symbol>
        <symbol id="i-refresh" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6" />
          </g>
        </symbol>
        <symbol id="i-shield" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l7 3v5.5c0 4.5-3 7.8-7 9.5-4-1.7-7-5-7-9.5V6z" />
            <path d="M9 12l2 2 4-4" />
          </g>
        </symbol>
        <symbol id="i-lock" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
            <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
          </g>
        </symbol>
        <symbol id="i-external" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 4h6v6M20 4l-8 8M18 14v5.5H4.5V6H10" />
          </g>
        </symbol>
      </defs>
    </svg>
  );
}
