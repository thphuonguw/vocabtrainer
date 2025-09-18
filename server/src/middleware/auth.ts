import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { User, IUser } from '../models/User';

export interface AuthedRequest extends Request {
  user?: { uid: string; email: string; role?: string; id: string };
}

export const authenticate = async (req: AuthedRequest, res: Response, next: NextFunction) => {
  try {
    // Skip authentication for OPTIONS requests (CORS preflight)
    if (req.method === 'OPTIONS') {
      return next();
    }
    
    console.log('=== authenticate middleware called ===');
    console.log('Headers:', req.headers);
    
    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    
    console.log('Authorization header:', header);
    console.log('Extracted token:', token ? token.substring(0, 20) + '...' : 'none');
    
    if (!token) {
      console.log('No token provided');
      return res.status(401).json({ success: false, message: 'Thiếu token' });
    }

    console.log('Verifying token...');
    const payload = verifyAccessToken(token);
    console.log('Token payload:', payload);
    
    if (!payload.mongoUserId) {
      console.log('Token missing mongoUserId');
      return res.status(401).json({ success: false, message: 'Token không có mongoUserId' });
    }
    
    console.log('Setting req.user with:', { 
      uid: payload.uid, 
      email: payload.email, 
      role: payload.role,
      id: payload.mongoUserId
    });
    
    // Fetch user status to block if needed
    const dbUser = await User.findById(payload.mongoUserId).lean();
    if (!dbUser) {
      return res.status(401).json({ success: false, message: 'User không tồn tại' });
    }
    if ((dbUser as any).status === 'blocked') {
      return res.status(403).json({ success: false, message: 'Tài khoản đã bị khóa' });
    }

    req.user = { 
      uid: payload.uid, 
      email: payload.email, 
      role: dbUser.role || payload.role,
      id: payload.mongoUserId
    };
    
    console.log('req.user set successfully, calling next()');
    next();
  } catch (e: any) {
    console.error('Authentication error:', e);
    console.error('Error stack:', e.stack);
    return res.status(401).json({ success: false, message: e.message || 'Token không hợp lệ' });
  }
};

export const requireRole = (role: 'admin' | 'user') => {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    try {
      // Skip role check for OPTIONS requests (CORS preflight)
      if (req.method === 'OPTIONS') {
        return next();
      }
      
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Chưa xác thực' });
      }
      // Chuẩn hóa: mọi role khác 'admin' đều coi là 'user'
      const rawRole = (req.user.role || 'user') as string;
      const userRole = (rawRole === 'admin') ? 'admin' : 'user';
      if (role === 'admin' && userRole !== 'admin') {
        return res.status(403).json({ success: false, message: 'Không có quyền admin' });
      }
      next();
    } catch (e: any) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
  };
};

