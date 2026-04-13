'use client';

import { motion } from 'framer-motion';
import { Activity, AlertTriangle, Droplets, Leaf, Waves } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { mockData } from '@/lib/mock-data';
import { SoilRecord } from '@/lib/types';

type LoadState = 'loading' | 'ready' | 'error';

const endpoint = process.env.NEXT_PUBLIC_SHEET_API_URL;

function normalizeRecord(item: Record<string, unknown>): SoilRecord | null {
  const timestamp =
    String(item.timestamp ?? item.time ?? item.created_at ?? item.createdAt ?? '').trim();
  const moistureRaw = Number(item.moisture ?? item.moisture_percent ?? item.humidity);
  const adcRaw = Number(item.adc ?? item.adc_value ?? item.sensor);

  if (!timestamp || Number.isNaN(moistureRaw) || Number.isNaN(adcRaw)) {
    return null;
  }

  return {
    timestamp,
    moisture: Math.round(moistureRaw),
    adc: Math.round(adcRaw)
  };
}

export default function Dashboard() {
  const [state, setState] = useState<LoadState>('loading');
  const [records, setRecords] = useState<SoilRecord[]>([]);
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      if (!endpoint) {
        if (mounted) {
          setRecords(mockData);
          setUsingFallback(true);
          setState('error');
        }
        return;
      }

      try {
        const res = await fetch(endpoint, { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const json: unknown = await res.json();
        const source = Array.isArray(json)
          ? json
          : Array.isArray((json as { data?: unknown[] })?.data)
            ? (json as { data: unknown[] }).data
            : [];

        const parsed = source
          .map((entry) => normalizeRecord(entry as Record<string, unknown>))
          .filter((entry): entry is SoilRecord => entry !== null);

        if (!parsed.length) {
          throw new Error('Empty dataset');
        }

        if (mounted) {
          setRecords(parsed);
          setState('ready');
        }
      } catch {
        if (mounted) {
          setRecords(mockData);
          setUsingFallback(true);
          setState('error');
        }
      }
    };

    void load();

    return () => {
      mounted = false;
    };
  }, []);

  const latest = records[records.length - 1];

  const metrics = useMemo(() => {
    if (!records.length) {
      return {
        avgMoisture: 0,
        avgAdc: 0,
        minMoisture: 0
      };
    }

    const totalMoisture = records.reduce((sum, row) => sum + row.moisture, 0);
    const totalAdc = records.reduce((sum, row) => sum + row.adc, 0);
    const minMoisture = Math.min(...records.map((row) => row.moisture));

    return {
      avgMoisture: Math.round(totalMoisture / records.length),
      avgAdc: Math.round(totalAdc / records.length),
      minMoisture
    };
  }, [records]);

  const status = latest?.moisture ?? 0;
  const statusLabel = status >= 50 ? 'Healthy' : status >= 35 ? 'Monitor' : 'Dry';
  const statusClass =
    status >= 50
      ? 'bg-emerald-100 text-emerald-700'
      : status >= 35
        ? 'bg-amber-100 text-amber-700'
        : 'bg-rose-100 text-rose-700';

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 p-4 sm:p-8">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-white/80 p-6 shadow-soft backdrop-blur"
      >
        <div className="absolute right-4 top-4 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
          Live Soil Monitor
        </div>
        <div className="grid gap-6 md:grid-cols-2 md:items-center">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-moss md:text-4xl">
              Garden Soil Moisture Dashboard
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">
              A calm and modern view of your plant bed conditions, with moisture and ADC trends from your
              sensor stream.
            </p>
          </div>
          <div className="rounded-2xl bg-mist p-4 font-mono text-xs text-emerald-900">
            <p>{'<sensor node="bed-01">'}</p>
            <p className="pl-3">{`<moisture value="${latest?.moisture ?? '--'}%" />`}</p>
            <p className="pl-3">{`<adc value="${latest?.adc ?? '--'}" />`}</p>
            <p>{'</sensor>'}</p>
            <div className="mt-3 h-16 rounded-xl border border-emerald-200 bg-white p-2">
              <div className="h-full w-full rounded-lg bg-gradient-to-r from-sage to-leaf/60" />
            </div>
          </div>
        </div>
      </motion.section>

      {state === 'loading' ? (
        <section className="rounded-3xl bg-white p-10 text-center shadow-soft">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600" />
          <p className="text-sm text-slate-600">Loading sensor data...</p>
        </section>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'Current Moisture',
                value: `${latest?.moisture ?? '--'}%`,
                icon: <Droplets className="h-5 w-5 text-leaf" />
              },
              {
                title: 'Current ADC',
                value: `${latest?.adc ?? '--'}`,
                icon: <Activity className="h-5 w-5 text-leaf" />
              },
              {
                title: 'Average Moisture',
                value: `${metrics.avgMoisture}%`,
                icon: <Waves className="h-5 w-5 text-leaf" />
              },
              {
                title: 'Soil Status',
                value: statusLabel,
                icon: <Leaf className="h-5 w-5 text-leaf" />
              }
            ].map((card) => (
              <motion.article
                key={card.title}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="rounded-2xl bg-white p-5 shadow-soft"
              >
                <div className="flex items-start justify-between">
                  <p className="text-sm text-slate-500">{card.title}</p>
                  {card.icon}
                </div>
                <p className="mt-4 text-2xl font-semibold text-slate-800">{card.value}</p>
              </motion.article>
            ))}
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <article className="rounded-2xl bg-white p-4 shadow-soft">
              <h2 className="mb-3 text-sm font-semibold text-slate-700">Moisture Trend (%)</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer>
                  <LineChart data={records}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#dcefe1" />
                    <XAxis dataKey="timestamp" tick={{ fontSize: 11 }} minTickGap={20} />
                    <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
                    <Tooltip />
                    <Line type="monotone" dataKey="moisture" stroke="#2D6A4F" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="rounded-2xl bg-white p-4 shadow-soft">
              <h2 className="mb-3 text-sm font-semibold text-slate-700">ADC Trend</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer>
                  <LineChart data={records}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#dcefe1" />
                    <XAxis dataKey="timestamp" tick={{ fontSize: 11 }} minTickGap={20} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="adc" stroke="#40916C" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </article>
          </section>

          <section className="rounded-2xl bg-white p-4 shadow-soft">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-700">Recent History</h2>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusClass}`}>{statusLabel}</span>
                {usingFallback && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Fallback data
                  </span>
                )}
              </div>
            </div>

            {state === 'error' && (
              <p className="mb-3 text-xs text-amber-700">
                Live endpoint unavailable. Showing fallback mock data for stability.
              </p>
            )}

            <div className="table-scroll overflow-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Timestamp</th>
                    <th className="px-3 py-2">Moisture (%)</th>
                    <th className="px-3 py-2">ADC</th>
                  </tr>
                </thead>
                <tbody>
                  {[...records].slice(-8).reverse().map((row) => (
                    <tr key={`${row.timestamp}-${row.adc}`} className="border-t border-slate-100">
                      <td className="px-3 py-2 text-slate-600">{row.timestamp}</td>
                      <td className="px-3 py-2 font-medium text-slate-700">{row.moisture}</td>
                      <td className="px-3 py-2 text-slate-700">{row.adc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
