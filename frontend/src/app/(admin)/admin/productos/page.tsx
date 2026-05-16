import React from "react";
import ProductosTable from "@/components/admin/productos-table/ProductosTable";
import ModalNuevo from "@/components/admin/products-modals/ModalNuevo";
import ModalVer from "@/components/admin/products-modals/ModalVer";
import ModalEliminar from "@/components/admin/products-modals/ModalEliminar";

export default function AdminProductosPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="bg-white p-6 shadow-sm rounded-lg border border-gray-100">
        <h1 className="text-2xl font-bold text-gray-800">Productos</h1>
        <p className="text-gray-500 text-sm mt-1">Gestión integral del catálogo de productos</p>
      </div>

      <ProductosTable />

      {/* Modals */}
      <ModalNuevo />
      <ModalVer />
      <ModalEliminar />
    </div>
  );
}
