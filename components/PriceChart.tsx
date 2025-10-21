'use client';

import React from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

interface PriceChartProps {
  data: Array<{ timestamp: number; price: number }>;
  predicted?: Array<{ timestamp: number; price: number; upper?: number; lower?: number }>;
  fiat: string;
}

export default function PriceChart({ data, predicted, fiat }: PriceChartProps) {
  const pastLabels = data.map((d) => new Date(d.timestamp).toLocaleDateString());
  const pastPrices = data.map((d) => d.price);

  const predLabels = predicted ? predicted.map((p) => new Date(p.timestamp).toLocaleDateString()) : [];
  const predPrices = predicted ? predicted.map((p) => p.price) : [];

  const labels = [...pastLabels, ...predLabels];

  const datasets: any[] = [
    {
      label: `Historical (${fiat.toUpperCase()})`,
      data: [...pastPrices, ...new Array(predPrices.length).fill(null)],
      fill: false,
      borderColor: 'rgba(99,102,241,1)',
      backgroundColor: 'rgba(99,102,241,0.5)'
    }
  ];

  if (predicted && predPrices.length > 0) {
    datasets.push({
      label: `Predicted (${fiat.toUpperCase()})`,
      data: [...new Array(pastPrices.length).fill(null), ...predPrices],
      borderDash: [6, 6],
      borderColor: 'rgba(16,185,129,1)',
      backgroundColor: 'rgba(16,185,129,0.4)'
    });

    // If upper/lower exist, add area between as dataset (using fill between)
    const hasBands = predicted.every((p) => typeof p.upper === 'number' && typeof p.lower === 'number');
    if (hasBands) {
      const upp = predicted.map((p) => p.upper as number);
      const low = predicted.map((p) => p.lower as number);
      datasets.push({
        label: 'Prediction upper',
        data: [...new Array(pastPrices.length).fill(null), ...upp],
        borderColor: 'rgba(16,185,129,0.0)',
        backgroundColor: 'rgba(16,185,129,0.12)',
        fill: '+1'
      });
      datasets.push({
        label: 'Prediction lower',
        data: [...new Array(pastPrices.length).fill(null), ...low],
        borderColor: 'rgba(16,185,129,0.0)',
        backgroundColor: 'rgba(16,185,129,0.12)',
        fill: '-1'
      });
    }
  }

  const chartData = { labels, datasets };

  const options = {
    responsive: true,
    interaction: { mode: 'index' as const, intersect: false },
    stacked: false,
    plugins: {
      legend: { position: 'top' as const },
      title: { display: false }
    },
    scales: {
      y: { type: 'linear' as const }
    }
  };

  return <Line options={options} data={chartData} />;
}
