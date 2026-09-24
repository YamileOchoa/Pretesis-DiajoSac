import React from "react";
import BrandsTable from "@/components/admin/brands-modals/BrandsTable";
import BrandModalNuevo from "@/components/admin/brands-modals/BrandModalNuevo";
import BrandModalVer from "@/components/admin/brands-modals/BrandModalVer";
import BrandModalEliminar from "@/components/admin/brands-modals/BrandModalEliminar";

export default function AdminMarcasPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="bg-white p-6 shadow-sm rounded-lg border border-gray-100">
        <h1 className="text-2xl font-bold text-gray-800">Marcas</h1>
        <p className="text-gray-500 text-sm mt-1">Gestión integral del catálogo de marcas</p>
      </div>

      <BrandsTable />

      {/* Modals */}
      <BrandModalNuevo />
      <BrandModalVer />
      <BrandModalEliminar />
    </div>
  );
}
