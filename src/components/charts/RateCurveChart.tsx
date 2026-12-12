"use client";

import React, { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  calculateBorrowRatePerYearRay,
  calculateSupplyAprRay,
  RAY,
} from "@/lib/risk/riskEngine";

export function RateCurveChart({
  currentUtilizationRay,
  reserveFactorBps,
}: {
  currentUtilizationRay: bigint;
  reserveFactorBps: number;
}) {
  const currentUtilPct = Math.min(100, Math.round((Number(currentUtilizationRay) / 1e27) * 100));

  const data = useMemo(() => {
    const points: { util: number; borrowApr: number; supplyApr: number }[] = [];
    for (let u = 0; u <= 100; u += 5) {
      const uRay = (BigInt(u) * RAY) / 100n;
      const borrowRay = calculateBorrowRatePerYearRay(uRay);
      const supplyRay = calculateSupplyAprRay(uRay, reserveFactorBps);
      points.push({
        util: u,
        borrowApr: Number(((Number(borrowRay) / 1e27) * 100).toFixed(2)),
        supplyApr: Number(((Number(supplyRay) / 1e27) * 100).toFixed(2)),
      });
    }
    return points;
  }, [reserveFactorBps]);

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
          <XAxis
            dataKey="util"
            tickFormatter={(v) => `${v}%`}
            stroke="#64748b"
            fontSize={12}
          />
          <YAxis
            tickFormatter={(v) => `${v}%`}
            stroke="#64748b"
            fontSize={12}
            width={44}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              borderRadius: "10px",
              fontSize: "12px",
            }}
            formatter={(value: unknown, name: string) => [
              `${value}% APR`,
              name === "borrowApr" ? "Borrow APR" : "Supply APR",
            ]}
            labelFormatter={(label) => `Utilization: ${label}%`}
          />
          <ReferenceLine
            x={80}
            stroke="#f59e0b"
            strokeDasharray="4 4"
            label={{ value: "Kink 80%", position: "top", fill: "#f59e0b", fontSize: 11 }}
          />
          <ReferenceLine
            x={currentUtilPct}
            stroke="#0052FF"
            strokeWidth={2}
            label={{
              value: `Now (${currentUtilPct}%)`,
              position: "insideTopRight",
              fill: "#3B82F6",
              fontSize: 11,
            }}
          />
          <Area
            type="monotone"
            dataKey="borrowApr"
            stroke="#0052FF"
            strokeWidth={2}
            fill="#0052FF"
            fillOpacity={0.14}
            isAnimationActive={false}
          />
          <Area
            type="monotone"
            dataKey="supplyApr"
            stroke="#10b981"
            strokeWidth={2}
            fill="#10b981"
            fillOpacity={0.1}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
