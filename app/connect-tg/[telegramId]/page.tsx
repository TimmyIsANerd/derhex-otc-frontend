"use client";

import { useEffect } from "react";
import { FaCheckCircle } from "react-icons/fa";

export default function ConnectTgPage() {
  useEffect(() => {
    const timer = setTimeout(() => {
      window.close();
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white">
      <FaCheckCircle className="text-6xl text-green-500 mb-4" />
      <h1 className="text-2xl font-bold">Verification Complete!</h1>
      <p className="text-lg">You can now close this window.</p>
    </div>
  );
}
