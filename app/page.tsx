'use client';

import React, { useState } from 'react';
import CryptoConverter from '../components/CryptoConverter';

export default function Home() {
  return (
    <main className="bg-gray-800 rounded-xl shadow-lg shadow-black/20 p-6 border border-gray-700">
      <h1 className="text-2xl font-semibold mb-4 text-gray-100">Crypto Converter</h1>
      <CryptoConverter />
    </main>
  );
}
