import api from "./api";
import { getQueue, clearQueue } from "./offlineQueueService";

export async function syncOfflineQueue() {
  const queue = await getQueue();

  for (const item of queue) {
    try {
      await api({
        method: item.method,
        url: item.endpoint,
        data: item.data,
      });
    } catch (error) {
      console.warn("Offline sync paused:", error.response?.status || error.message);
      return;
    }
  }

  await clearQueue();
}
