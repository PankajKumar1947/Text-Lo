import { Server } from "socket.io";
import { getStoreData, updateStoreContent, updateStoreLanguage } from "../store/store.service.js";

export function initializeSocketHandlers(io: Server) {
  io.on("connection", (socket) => {
    console.log(`Connection Established `);

    socket.on("join-room", async (slug: string) => {
      socket.join(slug);
      console.log("Room joined with slug=" + slug);
      const { content, language } = await getStoreData(slug);
      io.to(slug).emit("receive-message", content);
      io.to(slug).emit("receive-language", language);
    });

    socket.on("send-message", async ({ slug, message }: { slug: string; message: string }) => {
      console.log("message received on server= " + message);
      await updateStoreContent(slug, message);
      io.to(slug).emit("receive-message", message);
    });

    socket.on("change-language", async ({ slug, language }: { slug: string; language: string }) => {
      await updateStoreLanguage(slug, language);
      io.to(slug).emit("receive-language", language);
    });
  });
}