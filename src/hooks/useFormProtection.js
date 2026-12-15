import { useRef, useCallback } from 'react';

// Not a word browsers autofill (company, url, email...), so real visitors' autofill leaves it empty.
const FIELD_NAME = 'hp_berg_check';
const MIN_SUBMIT_TIME_MS = 3000;

/**
 * Honeypot + timing-based bot protection for forms.
 *
 * Usage:
 *   const { honeypotProps, isBot } = useFormProtection();
 *   // Add <input {...honeypotProps} /> inside the form
 *   // Call isBot() in the submit handler — if true, silently discard
 */
export function useFormProtection() {
  const mountedAt = useRef(Date.now());
  const honeypotRef = useRef(null);

  const honeypotProps = {
    name: FIELD_NAME,
    ref: honeypotRef,
    tabIndex: -1,
    autoComplete: 'off',
    'aria-hidden': true,
    className: '_fld_x',
    // display:none keeps browser autofill from filling it; bots reading the HTML still see it.
    style: { display: 'none' },
  };

  const isBot = useCallback(() => {
    const honeypotFilled = honeypotRef.current?.value?.length > 0;
    const tooFast = Date.now() - mountedAt.current < MIN_SUBMIT_TIME_MS;
    return honeypotFilled || tooFast;
  }, []);

  return { honeypotProps, isBot, fieldName: FIELD_NAME };
}
