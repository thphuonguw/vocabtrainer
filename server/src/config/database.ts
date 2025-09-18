import mongoose from "mongoose";

const connectDB = async (): Promise<void> => {
    const rawUri = process.env.MONGODB_URI?.trim();
    if (!rawUri) {
        console.error("[MongoDB] Missing MONGODB_URI in .env");
        return;
    }

    // Nếu URI kết thúc bằng '/', thêm tên database mặc định để tránh lỗi Atlas
    const uri = rawUri.endsWith("/") ? `${rawUri}english_vocab` : rawUri;

    try {
        await mongoose.connect(uri);
        console.log("✅ MongoDB Connected");
    } catch (error) {
        console.error("❌ MongoDB connection failed:", error);
        // Trong development, thử reconnect thay vì thoát process
        if (process.env.NODE_ENV !== "production") {
            console.log("↻ Retry connecting in 5s...");
            setTimeout(connectDB, 5000);
        } else {
            process.exit(1);
        }
    }
};

export default connectDB;