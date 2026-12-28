import mongoose from "mongoose";
import { MONGODB_URI } from "../config";
import { safeErrorMessage } from "../utils/logging";

let connectionPromise: Promise<void> | undefined;

export async function connectDatabase() {
    if (mongoose.connection.readyState === 1) return;

    if (!connectionPromise) {
        connectionPromise = mongoose.connect(MONGODB_URI, {
            serverSelectionTimeoutMS: 10_000,
            connectTimeoutMS: 10_000,
        }).then(async () => {
            console.log("Connected to MongoDB");

            try {
                const coll = mongoose.connection.collection("collections");
                const indexes = await coll.indexes();
                const legacyName = "consumerId_1_type_1_itemId_1";
                if (indexes.some((idx: any) => idx.name === legacyName)) {
                    await coll.dropIndex(legacyName);
                    console.log(`Dropped legacy index ${legacyName}`);
                }
            } catch (error: any) {
                if (error.codeName !== "IndexNotFound") {
                    console.warn("Error while cleaning up indexes:", safeErrorMessage(error));
                }
            }
        });
    }

    try {
        await connectionPromise;
    } catch (error) {
        connectionPromise = undefined;
        console.error("Database connection failed:", safeErrorMessage(error));
        throw error;
    }
}