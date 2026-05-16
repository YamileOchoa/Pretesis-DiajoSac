import axiosAdminInstance from "../../axiosAdminInstance";

export interface WebinarData {
  title: string;
  description?: string;
  event_date: string;
  start_time: string;
  end_time: string;
}

// =====================
// WEBINARS
// =====================

export const getAdminWebinars = async () => {
  try {
    const response = await axiosAdminInstance.get("/admin/webinars/");
    return response.data;
  } catch (error: any) {
    throw new Error("Error al obtener los webinars");
  }
};

export const getAdminWebinarById = async (id: number) => {
  try {
    const response = await axiosAdminInstance.get(`/admin/webinars/${id}`);
    return response.data;
  } catch (error: any) {
    throw new Error("Error al obtener el webinar");
  }
};

export const createWebinar = async (webinarData: WebinarData) => {
  try {
    const response = await axiosAdminInstance.post(
      "/admin/webinars/",
      webinarData,
    );
    return response.data;
  } catch (error: any) {
    throw new Error("Error al crear el webinar");
  }
};

export const updateWebinar = async (id: number, webinarData: WebinarData) => {
  try {
    const response = await axiosAdminInstance.put(
      `/admin/webinars/${id}`,
      webinarData,
    );
    return response.data;
  } catch (error: any) {
    throw new Error("Error al actualizar el webinar");
  }
};

export const toggleWebinar = async (id: number) => {
  try {
    const response = await axiosAdminInstance.patch(
      `/admin/webinars/${id}/toggle`,
    );
    return response.data;
  } catch (error: any) {
    throw new Error("Error al actualizar el estado del webinar");
  }
};

export const deleteWebinar = async (id: number) => {
  try {
    await axiosAdminInstance.delete(`/admin/webinars/${id}`);
  } catch (error: any) {
    throw new Error("Error al eliminar el webinar");
  }
};

// =====================
// INSCRIPCIONES
// =====================

export const getAllRegistrations = async () => {
  // ← AGREGAR
  try {
    const response = await axiosAdminInstance.get(
      "/admin/webinars/registrations/all",
    );
    return response.data;
  } catch (error: any) {
    throw new Error("Error al obtener las inscripciones");
  }
};

export const getWebinarRegistrations = async (id: number) => {
  try {
    const response = await axiosAdminInstance.get(
      `/admin/webinars/${id}/registrations`,
    );
    return response.data;
  } catch (error: any) {
    throw new Error("Error al obtener las inscripciones");
  }
};

export const toggleRespondRegistration = async (id: number) => {
  try {
    const response = await axiosAdminInstance.patch(
      `/admin/webinars/registrations/${id}/respond`,
    );
    return response.data;
  } catch (error: any) {
    throw new Error("Error al actualizar el estado de la inscripción");
  }
};
