import type { ContactForm } from "../../types/ContactForm";
import axiosClientInstance from "../axiosClientInstance";
import { errorHandler } from "../utils/errorHandler";

export const sendContactForm = async (
    contactData: ContactForm,
): Promise<boolean> => {
    try {
        await axiosClientInstance.post(
            "/contact-forms/",
            contactData,
        );
        return true;
    } catch (error) {
        throw errorHandler(error);
    }
};
