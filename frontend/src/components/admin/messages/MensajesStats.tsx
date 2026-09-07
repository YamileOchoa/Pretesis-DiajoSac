"use client";

import React from "react";

interface MensajesStatsProps {
  contactsCount: number;
  registrationsCount: number;
}

const MensajesStats: React.FC<MensajesStatsProps> = ({ contactsCount, registrationsCount }) => {
  const totalCount = contactsCount + registrationsCount;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      <div 
        className="bg-white rounded-xl p-5 border flex items-center gap-4"
        style={{ borderColor: "#bbf7d0" }}
      >
        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-green-50 text-green-600">
          <span className="text-xl font-extrabold">{contactsCount}</span>
        </div>
        <p className="m-0 text-sm font-medium text-gray-500">Mensajes de contacto</p>
      </div>

      <div 
        className="bg-white rounded-xl p-5 border flex items-center gap-4"
        style={{ borderColor: "#bae6fd" }}
      >
        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-cyan-50 text-cyan-600">
          <span className="text-xl font-extrabold">{registrationsCount}</span>
        </div>
        <p className="m-0 text-sm font-medium text-gray-500">Inscripciones a webinars</p>
      </div>

      <div 
        className="bg-white rounded-xl p-5 border flex items-center gap-4"
        style={{ borderColor: "#e9d5ff" }}
      >
        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-purple-50 text-purple-600">
          <span className="text-xl font-extrabold">{totalCount}</span>
        </div>
        <p className="m-0 text-sm font-medium text-gray-500">Total recibidos</p>
      </div>
    </div>
  );
};

export default MensajesStats;
