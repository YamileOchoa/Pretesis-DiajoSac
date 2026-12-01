"use client";

import { useEffect } from "react";
import { getProductById } from "@/libs/api/productApi";

export default function TrackProductView({ id }: { id: number }) {
  useEffect(() => {
    getProductById("client", id).catch(() => {});
  }, [id]);

  return null;
}
