import dotenv from 'dotenv';
dotenv.config();

import admin from '../config/firebase';

async function main() {
  const email = process.env.ADMIN_EMAIL || 'admin@example.com';
  const password = process.env.ADMIN_PASSWORD || 'Phuong12102003.';
  try {
    const auth = admin.auth();
    let userRecord;
    try {
      userRecord = await auth.getUserByEmail(email);
      console.log('User existed:', userRecord.uid);
    } catch {
      userRecord = await auth.createUser({ email, password, emailVerified: true, displayName: 'Administrator' });
      console.log('User created:', userRecord.uid);
    }

    await auth.setCustomUserClaims(userRecord.uid, { role: 'admin' });
    console.log('Custom claim role=admin set for', email);
    console.log('DONE. Login with:', email, password);
  } catch (e: any) {
    console.error('Seed admin failed:', e?.message || e);
    process.exitCode = 1;
  }
}

main().then(()=>process.exit());


