import jwt, { SignOptions, Secret } from 'jsonwebtoken';
import type { StringValue } from 'ms';

export interface JWTPayload {
  uid: string;
  email: string;
  role?: string;
  mongoUserId?: string;
}

export const signAccessToken = (payload: JWTPayload): string => {
  const secret = (process.env.JWT_SECRET as string) as Secret;
  if (!secret) throw new Error('Missing JWT_SECRET');

  const expires: StringValue | number = (process.env.JWT_EXPIRES_IN && process.env.JWT_EXPIRES_IN.length > 0)
    ? (process.env.JWT_EXPIRES_IN as unknown as StringValue)
    : ('1h' as StringValue);

  const options: SignOptions = {
    expiresIn: expires,
    issuer: 'english-vocab-app',
  };

  return jwt.sign(payload, secret, options);
};

export const verifyAccessToken = (token: string): JWTPayload => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('Missing JWT_SECRET');
  return jwt.verify(token, secret) as JWTPayload;
};


