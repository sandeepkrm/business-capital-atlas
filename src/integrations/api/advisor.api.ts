import { apiRequest } from "./client";
type Input = { needs: string; amount: string; situation: string };
type Result = { summary: string; recommendations: { slug: string; reason: string }[]; lender_factors: { factor: string; explanation: string }[]; questions_to_ask: string[] };
export const advisorApi = { run(input: Input) { return apiRequest<Result>("/advisor", { method: "POST", body: JSON.stringify(input) }); } };
