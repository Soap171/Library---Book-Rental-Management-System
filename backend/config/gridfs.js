import mongoose from "mongoose";
import { Readable } from "stream";

export const getGridFSBucket = () => {
  if (!mongoose.connection.db) {
    throw new Error("Database not connected yet");
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: "covers",
  });
};

export const uploadToGridFS = (buffer, filename, contentType) => {
  return new Promise((resolve, reject) => {
    const bucket = getGridFSBucket();
    const uploadStream = bucket.openUploadStream(filename, {
      contentType,
    });

    Readable.from(buffer)
      .pipe(uploadStream)
      .on("error", (err) => reject(err))
      .on("finish", () => resolve(uploadStream.id));
  });
};
