"use client";

import React, { useState } from "react";
import CategoriesTable from "@/components/admin/categories-modals/CategoriesTable";
import CategoryModalNuevo from "@/components/admin/categories-modals/CategoryModalNuevo";
import CategoryModalVer from "@/components/admin/categories-modals/CategoryModalVer";
import CategoryModalEliminar from "@/components/admin/categories-modals/CategoryModalEliminar";

export default function AdminCategoriasPage() {
  // Estado para la comunicación entre componentes (React Pattern)
  const [refreshKey, setRefreshKey] = useState(0);

  // Estados de visibilidad de los modales
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  // Categoría seleccionada (para editar, ver o eliminar)
  const [selectedCategory, setSelectedCategory] = useState<any>(null);

  const handleRefresh = () => setRefreshKey(prev => prev + 1);

  // Handlers para abrir modales
  const handleOpenNew = () => {
    setSelectedCategory(null);
    setIsNewModalOpen(true);
  };

  const handleOpenEdit = (category: any) => {
    setSelectedCategory(category);
    setIsNewModalOpen(true); // Usamos el mismo modal para crear y editar
  };

  const handleOpenView = (category: any) => {
    setSelectedCategory(category);
    setIsViewModalOpen(true);
  };

  const handleOpenDelete = (category: any) => {
    setSelectedCategory(category);
    setIsDeleteModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-white p-6 shadow-sm rounded-lg border border-gray-100">
        <h1 className="text-2xl font-bold text-gray-800">Categorías</h1>
        <p className="text-gray-500 text-sm mt-1">Gestión integral del catálogo de categorías</p>
      </div>

      <CategoriesTable 
        refreshKey={refreshKey}
        onNew={handleOpenNew}
        onEdit={handleOpenEdit}
        onView={handleOpenView}
        onDelete={handleOpenDelete}
      />

      {/* Modals */}
      <CategoryModalNuevo 
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        onSuccess={handleRefresh}
        category={selectedCategory}
      />
      
      <CategoryModalVer 
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        category={selectedCategory}
      />
      
      <CategoryModalEliminar 
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onSuccess={handleRefresh}
        category={selectedCategory}
      />
    </div>
  );
}
