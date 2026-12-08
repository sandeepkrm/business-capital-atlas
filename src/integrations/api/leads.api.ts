import { apiRequest } from "./client";
export const leadsApi = {
  enquiry<T>(body: unknown) { return apiRequest<T>("/enquiries", { method: "POST", body: JSON.stringify(body) }); },
  partner<T>(body: unknown) { return apiRequest<T>("/partner-applications", { method: "POST", body: JSON.stringify(body) }); },
};
