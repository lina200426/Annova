import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from "firebase/storage";

import { storage, auth } from "@/lib/firebase";

async function uploadToCloudinary({ file, token, userId }) {
  const signatureResponse = await fetch("/api/CloudinarySignature", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  const signaturePayload = await signatureResponse.json().catch(() => ({}));

  if (!signatureResponse.ok) {
    throw new Error(
      signaturePayload.error || "Cloudinary signature request failed."
    );
  }

  const formData = new FormData();

  formData.append("file", file);
  formData.append("api_key", signaturePayload.apiKey);
  formData.append("timestamp", String(signaturePayload.timestamp));
  formData.append("signature", signaturePayload.signature);
  formData.append("folder", signaturePayload.folder);
  formData.append("public_id", signaturePayload.publicId);
  formData.append("upload_preset", signaturePayload.uploadPreset || "");

  const uploadResponse = await fetch(
    `https://api.cloudinary.com/v1_1/${signaturePayload.cloudName}/raw/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  const payload = await uploadResponse.json().catch(() => ({}));

  if (!uploadResponse.ok) {
    throw new Error(
      payload.error?.message || "Cloudinary upload failed."
    );
  }

  return {
    name: file.name,
    path: payload.public_id,
    url: payload.secure_url,
    contentType: "application/pdf",
    size: payload.bytes || file.size,
    storage: "cloudinary",
    uploadedBy: userId,
  };
}

export async function uploadSubmissionPdf({
  file,
  eventId,
  userId,
  submissionId,
}) {
  const filePath = `submissions/${eventId}/${userId}/${submissionId}.pdf`;

  try {
    const fileRef = ref(storage, filePath);

    await uploadBytes(fileRef, file, { contentType: "application/pdf" });
    const url = await getDownloadURL(fileRef);

    return {
      file: {
        name: file.name,
        path: filePath,
        url,
        contentType: "application/pdf",
        size: file.size,
        storage: "firebase",
        uploadedBy: userId,
      },
      cleanup: async () => {
        try {
          await deleteObject(fileRef);
        } catch (error) {
          console.warn("Firebase Storage cleanup failed:", error);
        }
      },
    };
  } catch (storageError) {
    console.warn(
      "Firebase Storage unavailable, falling back to Cloudinary:",
      storageError?.code || storageError?.message
    );
  }

  const token = await auth.currentUser?.getIdToken();

  if (!token) {
    throw new Error("Vous devez être connecté pour déposer un document.");
  }

  const cloudinaryFile = await uploadToCloudinary({ file, token, userId });

  return {
    file: cloudinaryFile,
    cleanup: async () => {
      // Cloudinary deletion must happen server-side; the public upload is
      // already recorded only after the Firestore write succeeds.
    },
  };
}
