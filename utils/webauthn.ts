/**
 * Browser side of passkey (WebAuthn) ceremonies. The server sends options as JSON, and
 * the browser's JSON helpers convert them, so no WebAuthn library is needed.
 */

/** Whether the browser has the WebAuthn JSON helpers. */
export function isPasskeySupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential?.parseCreationOptionsFromJSON === 'function' &&
    typeof window.PublicKeyCredential?.parseRequestOptionsFromJSON === 'function'
  );
}

/** Asks the browser to create a passkey. */
export async function createPasskeyCredential(
  options: PublicKeyCredentialCreationOptionsJSON
): Promise<RegistrationResponseJSON> {
  const credential = await navigator.credentials.create({
    publicKey: PublicKeyCredential.parseCreationOptionsFromJSON(options),
  });
  if (!(credential instanceof PublicKeyCredential)) {
    throw new TypeError('The browser did not create a passkey');
  }
  return credential.toJSON() as RegistrationResponseJSON;
}

/** Asks the browser to sign in with one of its stored passkeys. */
export async function getPasskeyCredential(
  options: PublicKeyCredentialRequestOptionsJSON
): Promise<AuthenticationResponseJSON> {
  const credential = await navigator.credentials.get({
    publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(options),
  });
  if (!(credential instanceof PublicKeyCredential)) {
    throw new TypeError('The browser did not return a passkey');
  }
  return credential.toJSON() as AuthenticationResponseJSON;
}

/**
 * Whether the user closed the browser's passkey prompt. Browsers report a timeout and
 * a missing passkey the same way, so treat all three as a cancel, not an error.
 */
export function isPasskeyCancelled(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'NotAllowedError';
}

/** Whether the device already holds a passkey for this account. */
export function isPasskeyAlreadyOnDevice(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'InvalidStateError';
}

// Order matters: most user agents also name the browsers that come later in the list.
const BROWSERS: ReadonlyArray<[RegExp, string]> = [
  [/Edg(A|iOS)?\//, 'Edge'],
  [/OPR\/|OPiOS\//, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];

const PLATFORMS: ReadonlyArray<[RegExp, string]> = [
  [/iPhone/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android'],
  [/CrOS/, 'ChromeOS'],
  [/Windows/, 'Windows'],
  [/Macintosh/, 'macOS'],
  [/Linux/, 'Linux'],
];

function findName(names: ReadonlyArray<[RegExp, string]>, userAgent: string): string | undefined {
  return names.find(([pattern]) => pattern.test(userAgent))?.[1];
}

/**
 * A default name for a new passkey, such as "Chrome on macOS". Returns an empty string
 * if the user agent is unknown.
 */
export function getDefaultPasskeyName(): string {
  const { userAgent, maxTouchPoints } = navigator;
  const browser = findName(BROWSERS, userAgent);
  const isIPad = /Macintosh/.test(userAgent) && maxTouchPoints > 1;
  const platform = isIPad ? 'iPad' : findName(PLATFORMS, userAgent);

  if (!browser || !platform) return browser ?? platform ?? '';
  return `${browser} on ${platform}`;
}
