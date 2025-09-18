import { Request, Response } from 'express';
import admin from '../config/firebase';
import { signAccessToken } from '../utils/jwt';
import { User, IUser } from '../models/User';

export const verifyFirebaseToken = async (req: Request, res: Response): Promise<void> => {
  try {
    const { idToken } = req.body as { idToken: string };
    
    if (!idToken) {
      res.status(400).json({ success: false, message: 'Thiếu Firebase ID token' });
      return;
    }

    // Verify Firebase ID token
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    const { uid, email, name, picture } = decodedToken;
    const claimedRole = (decodedToken as any)?.role as string | undefined;

    if (!uid || !email) {
      res.status(401).json({ success: false, message: 'Token không hợp lệ' });
      return;
    }

    // Tìm hoặc tạo user trong MongoDB
    let user = await User.findOne({ firebaseUid: uid });
    
    if (!user) {
      // Tạo user mới trong MongoDB
      user = new User({
        firebaseUid: uid,
        email,
        name: name || email.split('@')[0] || 'User',
        role: claimedRole && ['user','admin'].includes(claimedRole) ? claimedRole : 'user',
        avatar: picture || null
      });
      await user.save();
    } else {
      // Cập nhật thông tin user nếu cần
      user.email = email;
      user.name = name || user.name;
      user.avatar = picture || user.avatar;
      user.lastLoginAt = new Date();
      // Đồng bộ role từ custom claims nếu có
      if (claimedRole && ['user','admin'].includes(claimedRole) && user.role !== claimedRole) {
        user.role = claimedRole;
      }
      await user.save();
    }

    // Tạo JWT token cho session
    const token = signAccessToken({ 
      uid, 
      email, 
      role: user.role,
      mongoUserId: (user._id as any).toString()
    });

    res.json({ 
      success: true, 
      data: { 
        token,
        user: {
          id: user._id,
          firebaseUid: uid,
          email: user.email,
          name: user.name,
          role: user.role,
          avatar: user.avatar
        }
      } 
    });

  } catch (e: any) {
    console.error('Firebase token verification error:', e);
    res.status(401).json({ success: false, message: 'Token không hợp lệ' });
  }
};

// Endpoint để refresh user data
export const refreshUserData = async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid } = (req as any).user;
    
    const user = await User.findOne({ firebaseUid: uid });
    if (!user) {
      res.status(404).json({ success: false, message: 'User không tồn tại' });
      return;
    }

    res.json({ 
      success: true, 
      data: { 
        user: {
          id: user._id,
          firebaseUid: uid,
          email: user.email,
          name: user.name,
          role: user.role,
          avatar: user.avatar
        }
      } 
    });

  } catch (e: any) {
    console.error('Refresh user data error:', e);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
};


