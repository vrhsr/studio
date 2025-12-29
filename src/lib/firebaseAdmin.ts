// IMPORTANT: DO NOT CHECK THIS FILE INTO VERSION CONTROL IF IT CONTAINS SECRETS
import admin from 'firebase-admin';

// This is the shape of the service account file you download from Firebase
interface ServiceAccount {
  type: string;
  project_id: string;
  private_key_id: string;
  private_key: string;
  client_email: string;
  client_id: string;
  auth_uri: string;
  token_uri: string;
  auth_provider_x509_cert_url: string;
  client_x509_cert_url: string;
  universe_domain: string;
}

function getServiceAccount(): ServiceAccount {
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT;
  
  if (!serviceAccountJson) {
    throw new Error(
      'FIREBASE_SERVICE_ACCOUNT environment variable is not set. ' +
      'Please create a .env.local file and add the content of your Firebase service account JSON file to it.'
    );
  }
  
  try {
    // This is a common issue: .env files don't handle multiline strings well.
    // The private key from the downloaded JSON has real newlines. When pasted
    // into a .env file, they break JSON.parse. This regex specifically finds
    // the private_key field and replaces the literal newlines within its
    // value with the escaped `\n` sequence that JSON.parse expects.
    const sanitizedJson = serviceAccountJson.replace(/"private_key": "-----BEGIN PRIVATE KEY-----(.*?)-----END PRIVATE KEY-----"/s, (match, p1) => {
        const keyContent = p1.replace(/\n/g, '\\n');
        return `"private_key": "-----BEGIN PRIVATE KEY-----${keyContent}-----END PRIVATE KEY-----"`;
    });
    
    return JSON.parse(sanitizedJson);
  } catch (e: any) {
    throw new Error(
      `Failed to parse FIREBASE_SERVICE_ACCOUNT. Error: ${e.message}. ` +
      'Ensure the environment variable is a valid JSON string, with newlines in the private key properly escaped.'
    );
  }
}

/**
 * Initializes the Firebase Admin SDK, reusing the existing instance if available.
 */
function initializeAdminApp(): admin.app.App {
  if (admin.apps.length > 0) {
    return admin.apps[0]!;
  }

  const serviceAccount = getServiceAccount();

  return admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

// Initialize and export the admin app instance.
// Other server-side files can import this instance.
export const adminApp = initializeAdminApp();
export const adminAuth = admin.auth(adminApp);
export const adminFirestore = admin.firestore(adminApp);
