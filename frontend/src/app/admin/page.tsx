import React from "react";
import StatsGrid from "@/components/admin/stats-grid/StatsGrid";
import RecentProducts from "@/components/admin/recent-products/RecentProducts";
import RecentVideos from "@/components/admin/recent-videos/RecentVideos";
import QuickAccess from "@/components/admin/quick-access/QuickAccess";
import UpcomingWebinars from "@/components/admin/upcoming-webinars/UpcomingWebinars";

export default function AdminDashboard() {
  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="bg-white p-6 shadow-sm border border-gray-100">
        <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Bienvenido de vuelta, Admin</p>
      </div>

      <StatsGrid />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
        <RecentProducts />
        <QuickAccess />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4">
        <RecentVideos />
        <UpcomingWebinars />
      </div>
    </div>
  );
}