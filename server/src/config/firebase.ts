import * as admin from 'firebase-admin';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const credentials = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
};

if (!admin.apps.length) {
  if (credentials.projectId && credentials.clientEmail && credentials.privateKey) {
    admin.initializeApp({
      credential: admin.credential.cert(credentials as admin.ServiceAccount),
    });
    console.log('[firebase-admin] initialized via env vars');
  } else {
    const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.resolve(__dirname, '../../../english-vocab-app-ac486-firebase-adminsdk-fbsvc-36508b7163.json');
    if (fs.existsSync(credPath)) {
      try {
        const serviceAccount = JSON.parse(fs.readFileSync(credPath, 'utf8'));
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
        });
        console.log('[firebase-admin] initialized via service account file', credPath);
      } catch (e) {
        console.error('[firebase-admin] failed to read service account file', credPath, e);
      }
    } else {
      console.warn('[firebase-admin] missing credentials. Provide env vars or GOOGLE_APPLICATION_CREDENTIALS');
    }
  }
}

export const adminAuth = admin.auth();
export const adminDb = admin.firestore();
export default admin;