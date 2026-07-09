export function emitNotification(userId: string, payload: unknown) {
  const io = (globalThis as { __socketIO?: unknown }).__socketIO;
  if (io && typeof io === "object" && io !== null && "to" in io) {
    (io as { to: (room: string) => { emit: (event: string, data: unknown) => void } })
      .to(`user:${userId}`)
      .emit("notification:new", payload);
  }
}
