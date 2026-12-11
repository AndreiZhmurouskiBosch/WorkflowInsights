const credentialFiles = import.meta.glob('../data/credentials.json', { import: 'default' });

const DEFAULT_API_BASE_URL =
  'https://p2o-dt-data-api-ci-ibuy-accounting.apps.de3pro.osh.ipz001.internal.bosch.cloud';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getApiBaseUrl() {
  const configured = import.meta.env.VITE_DATA_API_BASE_URL;
  return (configured || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
}

async function resolveAuthHeaders() {
  const headers = { Accept: 'application/json' };
  const credentials = await credentialFiles['../data/credentials.json']?.();
  if (credentials?.key_type && credentials?.api_key) {
    headers[credentials.key_type] = credentials.api_key;
    return headers;
  }
  const envApiKey = import.meta.env.VITE_DATA_API_KEY;
  if (envApiKey) {
    headers['X-API-Key'] = envApiKey;
  }
  return headers;
}

async function parseErrorResponse(response) {
  let code = null;
  let message = `Request failed (${response.status} ${response.statusText})`;
  try {
    const body = await response.json();
    const detail = body?.detail;
    if (typeof detail === 'string' && detail.trim()) {
      message = detail.trim();
    } else if (detail && typeof detail === 'object' && !Array.isArray(detail)) {
      code = detail.code ?? null;
      if (typeof detail.message === 'string' && detail.message.trim()) {
        message = detail.message.trim();
      }
    } else if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0];
      if (typeof first?.msg === 'string') {
        message = first.msg;
      }
    }
  } catch {
    // Response was not JSON; keep HTTP status text fallback.
  }
  return { code, message };
}

export class P2ODTDataService {
  static URLbase = DEFAULT_API_BASE_URL;
  static URLmethod = 'api/v1/data/shopping-carts';
  static URLsubCategory = 'insight';

  static parseLocation(location = window.location) {
    const params = new URLSearchParams(location.search);
    const system = params.get('system')?.trim() || null;
    const client = params.get('client')?.trim() || null;
    const rawSegments = location.pathname
      .replace(/^\/+|\/+$/g, '')
      .split('/')
      .filter(Boolean);

    if (rawSegments.length > 1) {
      return {
        reference: '',
        system: null,
        client: null,
        pathError: 'Expected URL format: /<wescale-uuid> or /<cart-number>?system=phl&client=011',
      };
    }

    let reference;
    if (rawSegments.length === 1) {
      try {
        reference = decodeURIComponent(rawSegments[0]).trim();
      } catch {
        return {
          reference: '',
          system: null,
          client: null,
          pathError: 'Invalid URL encoding in shopping cart reference.',
        };
      }
    } else {
      reference = params.get('SCID')?.trim() || '';
    }

    return { reference, system, client, pathError: null };
  }

  static buildAppUrl({ reference, system = null, client = null }) {
    const trimmed = reference.trim();
    if (!trimmed) {
      return '/';
    }
    const path = `/${encodeURIComponent(trimmed)}`;
    if (UUID_PATTERN.test(trimmed)) {
      return path;
    }
    const query = new URLSearchParams();
    if (system) query.set('system', system);
    if (client) query.set('client', client);
    const qs = query.toString();
    return qs ? `${path}?${qs}` : path;
  }

  static async fetchInsight({ reference, system = null, client = null, signal } = {}) {
    if (!reference) {
      return {
        ok: false,
        status: null,
        code: 'missing_reference',
        errorMessage: null,
        data: null,
      };
    }

    const outboundParams = new URLSearchParams();
    if (system) outboundParams.set('system', system);
    if (client) outboundParams.set('client', client);

    const baseUrl = getApiBaseUrl();
    const qs = outboundParams.toString();
    const url = `${baseUrl}/${P2ODTDataService.URLmethod}/${encodeURIComponent(reference)}/${P2ODTDataService.URLsubCategory}${qs ? `?${qs}` : ''}`;

    try {
      const headers = await resolveAuthHeaders();
      const response = await fetch(url, { method: 'GET', headers, signal });

      if (!response.ok) {
        const { code, message } = await parseErrorResponse(response);
        return {
          ok: false,
          status: response.status,
          code,
          errorMessage: message,
          data: null,
        };
      }

      const data = await response.json();
      return {
        ok: true,
        status: response.status,
        code: null,
        errorMessage: null,
        data,
      };
    } catch (error) {
      if (error?.name === 'AbortError') {
        return {
          ok: false,
          status: null,
          code: 'aborted',
          errorMessage: null,
          data: null,
        };
      }
      return {
        ok: false,
        status: null,
        code: 'network_error',
        errorMessage: error?.message || 'Failed to reach Digital Twin Data API',
        data: null,
      };
    }
  }

  static async fetchDTData(signal) {
    const query = P2ODTDataService.parseLocation(window.location);
    if (query.pathError) {
      return {
        ok: false,
        status: null,
        code: 'invalid_path',
        errorMessage: query.pathError,
        data: null,
      };
    }
    return P2ODTDataService.fetchInsight({ ...query, signal });
  }
}
