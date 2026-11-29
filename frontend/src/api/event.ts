import { apiClient } from "./client";
import type { Event, EventData, EventSummary, EventWaveform } from "./types";

export const getEventList = async (telescopeName: string): Promise<Event[]> => {
  console.log(`Fetching events for telescope: ${telescopeName}`);
  const response = await apiClient.get<Event[]>(`/${telescopeName}/events`);
  return response.data;
};

export const getEventSummary = async (
  telescopeName: string,
  eventName: string,
): Promise<EventSummary> => {
  console.log(`Fetching event summary ${telescopeName}/${eventName}`);
  const response = await apiClient.get<EventSummary>(
    `/${telescopeName}/${eventName}/summary`,
  );
  return response.data;
};

export const getEventData = async (
  telescopeName: string,
  eventName: string,
): Promise<EventData> => {
  console.log(`Fetching event data ${telescopeName}/${eventName}`);
  const response = await apiClient.get<EventData>(
    `/${telescopeName}/${eventName}`,
  );
  return response.data;
};

export const getEventWaveform = async (
  telescopeName: string,
  eventName: string,
  pixel: number,
): Promise<EventWaveform> => {
  console.log(
    `Fetching event waveform ${telescopeName}/${eventName}/waveform/${pixel}`,
  );
  const response = await apiClient.get<EventWaveform>(
    `/${telescopeName}/${eventName}/waveform/${pixel}`,
  );
  return response.data;
};
