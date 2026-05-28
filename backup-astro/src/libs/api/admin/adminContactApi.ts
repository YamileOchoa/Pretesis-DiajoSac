import axiosAdminInstance from "../../axiosAdminInstance";

export const getAdminContacts = async () => {
  try {
    const response = await axiosAdminInstance.get("/admin/contacts/");
    return response.data;
  } catch (error: any) {
    throw new Error("Error al obtener los mensajes de contacto");
  }
};

export const getAdminContactById = async (id: number) => {
  try {
    const response = await axiosAdminInstance.get(`/admin/contacts/${id}`);
    return response.data;
  } catch (error: any) {
    throw new Error("Error al obtener el mensaje de contacto");
  }
};

export const deleteContact = async (id: number) => {
  try {
    await axiosAdminInstance.delete(`/admin/contacts/${id}`);
  } catch (error: any) {
    throw new Error("Error al eliminar el mensaje de contacto");
  }
};

export const toggleRespondContact = async (id: number) => {
  try {
    const response = await axiosAdminInstance.patch(
      `/admin/contacts/${id}/respond`,
    );
    return response.data;
  } catch (error: any) {
    throw new Error("Error al actualizar el estado del mensaje");
  }
};
