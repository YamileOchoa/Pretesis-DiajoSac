import { getAxiosInstance } from "../utils/getAxiosInstance";
import { errorHandler } from "../utils/errorHandler";
import type {
    WebinarRegistration,
    WebinarRegistrationCreate,
} from "../../types/WebinarRegistration";

export const submitWebinarFormApi = async (
    formData: WebinarRegistrationCreate,
    env: "server" | "client"
): Promise<WebinarRegistration> => {
    const axios = getAxiosInstance(env);

    try {
        const response = await axios.post(
            "/webinar-registrations/",
            formData
        );

        return response.data;
    } catch (error) {
        throw errorHandler(error);
    }
};