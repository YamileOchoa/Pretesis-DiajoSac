import { getAxiosInstance } from "../utils/getAxiosInstance";
import { errorHandler } from "../utils/errorHandler";
import type { WebinarRegistration } from "../../types/WebinarRegistration";

export const submitWebinarFormApi = async (
    formData: Omit<WebinarRegistration, "id" | "created_at">,
    env: "server" | "client"
): Promise<WebinarRegistration> => {
    const axios = getAxiosInstance(env);
    try {
        const response = await axios.post("/webinar-registrations/", formData);
        return response.data;
    } catch (error) {
        throw errorHandler(error);
    }
};
