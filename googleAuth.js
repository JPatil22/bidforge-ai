import fs from 'fs';
import { fileURLToPath } from 'url';
import { JWT } from 'google-auth-library';

// A Google Cloud service account lets Gemini run through Vertex AI, billed to its project.
// On Vercel paste the file's contents into GOOGLE_SERVICE_ACCOUNT_JSON; locally save the file here.
const LOCAL_FILE = fileURLToPath(new URL('./secrets/service-account.json', import.meta.url));

function readSource() {
  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) return process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (process.env.VERCEL || !fs.existsSync(LOCAL_FILE)) return '';
  return fs.readFileSync(LOCAL_FILE, 'utf8');
}

export const hasServiceAccount = () => Boolean(readSource());

let cached = { source: '', auth: null, projectId: '' };

// Returns the Vertex AI address for a model and a short-lived access token
export async function vertexRequest(model) {
  const source = readSource();
  if (source !== cached.source) {
    let credentials;
    try {
      credentials = JSON.parse(source);
    } catch {
      throw new Error('The service account is not valid JSON');
    }
    if (credentials?.type !== 'service_account' || !credentials.project_id || !credentials.private_key || !credentials.client_email) {
      throw new Error('That JSON is not a Google service account file');
    }
    cached = {
      source,
      projectId: credentials.project_id,
      auth: new JWT({
        email: credentials.client_email,
        key: credentials.private_key,
        scopes: ['https://www.googleapis.com/auth/cloud-platform']
      })
    };
  }

  const { token } = await cached.auth.getAccessToken(); // reused by the library until it expires
  return {
    url: `https://aiplatform.googleapis.com/v1/projects/${encodeURIComponent(cached.projectId)}/locations/global/publishers/google/models/${encodeURIComponent(model)}:generateContent`,
    headers: { Authorization: `Bearer ${token}` }
  };
}
