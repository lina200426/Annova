
import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { getAdminAuth } from "@/lib/firebase-admin";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function POST(request) {
  try {
    // 1. قراءة Firebase ID Token
    const authHeader = request.headers.get("Authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const idToken = authHeader.split("Bearer ")[1];

    // 2. التحقق من المستخدم
    const decodedToken = await getAdminAuth().verifyIdToken(idToken);

    // 3. إنشاء بيانات الرفع
    const timestamp = Math.floor(Date.now() / 1000);

    const paramsToSign = {
      timestamp,
      upload_preset: process.env.CLOUDINARY_UPLOAD_PRESET,
      folder: "annova/submissions",
      public_id: `submission_${decodedToken.uid}_${timestamp}`,
    };

    // 4. إنشاء Signature
    const signature = cloudinary.utils.api_sign_request(
      paramsToSign,
      process.env.CLOUDINARY_API_SECRET
    );

    return NextResponse.json({
      signature,
      timestamp,
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      folder: paramsToSign.folder,
      publicId: paramsToSign.public_id,
      uploadPreset: paramsToSign.upload_preset,
    });

  } catch (error) {
    console.error("Cloudinary signature error:", error);

    return NextResponse.json(
      { error: "Authentication or signature failed" },
      { status: 401 }
    );
  }
}
