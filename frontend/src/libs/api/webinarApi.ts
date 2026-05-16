import { getAxiosInstance } from "../utils/getAxiosInstance";
import { errorHandler } from "../utils/errorHandler";
import type { Webinar } from "../../types/Webinar";

export const getWebinarsApi = async (env: "server" | "client" = "client"): Promise<Webinar[]> => {
    const axios = getAxiosInstance(env);

    try {
        const response = await axios.get("/webinars/");
        return response.data;
    } catch (error) {
        console.log("WEBINARS ERROR:", error);
        throw errorHandler(error);
    }
};

export const getWebinarByIdApi = async (id: number, env: "server" | "client" = "client"): Promise<Webinar> => {
    const axios = getAxiosInstance(env);

    try {
        const response = await axios.get(`/webinars/${id}`);
        return response.data;
    } catch (error) {
        console.log("WEBINAR BY ID ERROR:", error);
        throw errorHandler(error);
    }
};