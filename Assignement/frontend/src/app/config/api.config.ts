/**
 * Local dev uses Angular proxy (/api → localhost:3000).
 * Dev Tunnel requires a separate tunnel on port 3000; API host swaps -4200 → -3000.
 */
export function getApiBaseUrl(): string {
  if (typeof window === 'undefined') {
    return '/api';
  }

  const { protocol, hostname } = window.location;

  if (hostname.includes('devtunnels.ms')) {
    const backendHost = hostname.replace('-4200', '-3000');
    return `${protocol}//${backendHost}/api`;
  }

  return '/api';
}

export function getSocketUrl(): string {
  if (typeof window === 'undefined') {
    return 'http://localhost:3000';
  }

  const { protocol, hostname } = window.location;

  if (hostname.includes('devtunnels.ms')) {
    const backendHost = hostname.replace('-4200', '-3000');
    return `${protocol}//${backendHost}`;
  }

  return 'http://localhost:3000';
}
