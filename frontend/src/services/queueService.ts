import api from "./api";
import type { QueueEntry, PaginatedQueue } from "../types/queue";

interface QueueFilters {
  date?: string;
  doctor?: number;
}

function extractQueue(data: PaginatedQueue | QueueEntry[]): QueueEntry[] {
  return Array.isArray(data) ? data : data.results ?? [];
}

export const getDailyQueue = async (
  filters: QueueFilters = {}
): Promise<QueueEntry[]> => {
  const response = await api.get<PaginatedQueue | QueueEntry[]>(
    "/appointments/queue/",
    { params: filters }
  );

  return extractQueue(response.data);
};

export const performQueueAction = async (
  id: number,
  action: "call" | "start" | "complete" | "skip"
): Promise<QueueEntry> => {
  const response = await api.post<QueueEntry>(
    `/appointments/queue/${id}/${action}/`
  );

  return response.data;
};