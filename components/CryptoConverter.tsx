'use client';

import React, { useState, useEffect } from 'react';
import { convertCurrency, getTopCryptos, getSupportedFiats } from '../lib/api';
import { getPriceHistory } from '../lib/history';
import PriceChart from './PriceChart';
import { predictPrice } from '../lib/predict';
import { getServerPrediction } from '../lib/predictClient';
import { Button } from './ui/button';
import { Select } from './ui/select';
import { cn } from '../lib/utils';

interface RateResponse {
  success: boolean;
  error?: string;
  rate?: number;
}

interface CryptoOption {
  value: string;
  label: string;
}

const LOADING_STATE = { value: '', label: 'Loading cryptocurrencies...' };

export default function CryptoConverter() {
  const [crypto, setCrypto] = useState('bitcoin');
  const [fiat, setFiat] = useState('usd');
  const [amount, setAmount] = useState('1');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cryptoOptions, setCryptoOptions] = useState<CryptoOption[]>([LOADING_STATE]);
  const fiats = getSupportedFiats();
  const [history, setHistory] = useState<Array<{ timestamp: number; price: number }>>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [showPrediction, setShowPrediction] = useState(false);
  const [predicted, setPredicted] = useState<Array<{ timestamp: number; price: number; upper?: number; lower?: number }>>([]);
  const [horizon, setHorizon] = useState<number>(60); // months
  const [useServerPrediction, setUseServerPrediction] = useState<boolean>(true);
  const [method, setMethod] = useState<string>('loglinear');
  const [diagnostics, setDiagnostics] = useState<any>(null);

  useEffect(() => {
    const loadCryptos = async () => {
      const coins = await getTopCryptos(50);
      setCryptoOptions(coins.length > 0 ? coins : [{ value: 'bitcoin', label: 'Bitcoin (BTC)' }]);
    };
    loadCryptos();
  }, []);

  useEffect(() => {
    const loadHistory = async () => {
      setHistoryLoading(true);
      const h = await getPriceHistory(crypto, fiat, 30);
      setHistory(h);
      setHistoryLoading(false);
    };
    loadHistory();
  }, [crypto, fiat]);

  useEffect(() => {
    const loadPred = async () => {
      if (!showPrediction || history.length <= 3) {
        setPredicted([]);
        return;
      }

      if (useServerPrediction) {
        try {
          const res = await getServerPrediction(crypto, fiat, horizon, method);
          if (res?.success && Array.isArray(res.data)) {
            setPredicted(res.data);
            setDiagnostics(res.diagnostics || null);
          } else if (res?.success && Array.isArray(res.data) === false && res?.data) {
            // some servers may wrap differently
            setPredicted(res.data || []);
            setDiagnostics(res.diagnostics || null);
          } else {
            // fallback to client-side if server fails
            const p = predictPrice(history, horizon);
            setPredicted(p);
            setDiagnostics(null);
          }
        } catch (err) {
          const p = predictPrice(history, horizon);
          setPredicted(p);
          setDiagnostics(null);
        }
      } else {
        const p = predictPrice(history, horizon);
        setPredicted(p);
      }
    };
    loadPred();
  }, [showPrediction, history]);

  async function handleConvert() {
    setError(null);
    setResult(null);
    const parsed = parseFloat(amount);
    if (isNaN(parsed) || parsed <= 0) {
      setError('Please enter a valid amount greater than 0');
      return;
    }
    setLoading(true);
    try {
      const res: RateResponse = await convertCurrency(crypto, fiat, parsed);
      if (!res.success) {
        setError(res.error || 'Conversion failed');
      } else {
        setResult(res.rate || null);
      }
    } catch (err: any) {
      setError(err?.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Select 
          value={crypto} 
          onChange={(e) => setCrypto(e.target.value)}
          options={cryptoOptions}
          disabled={cryptoOptions[0] === LOADING_STATE}
        />

        <Select 
          value={fiat} 
          onChange={(e) => setFiat(e.target.value)}
          options={fiats}
        />

        <input 
          className={cn(
            'flex h-9 w-full rounded-md border border-input bg-background px-3 py-2',
            'text-sm ring-offset-background placeholder:text-muted-foreground',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            'disabled:cursor-not-allowed disabled:opacity-50'
          )}
          type="number"
          min="0"
          step="any"
          value={amount} 
          onChange={(e) => setAmount(e.target.value)} 
          placeholder="Amount"
        />
      </div>

      <div className="flex items-center gap-3">
        <Button
          onClick={handleConvert}
          disabled={loading}
        >
          {loading ? 'Converting...' : 'Convert'}
        </Button>
        {error && <div className="text-destructive">{error}</div>}
      </div>

      {result !== null && (
        <div className={cn(
          'p-4 rounded-lg border',
          'bg-card text-card-foreground border-border'
        )}>
          <div className="text-sm text-muted-foreground">Result</div>
          <div className="text-2xl font-semibold">
            {result.toLocaleString(undefined, { maximumFractionDigits: 8 })} {fiat.toUpperCase()}
          </div>
        </div>
      )}

      <div>
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm text-muted-foreground">30-day price history</h3>
              <div className="mt-1 text-xs text-muted-foreground">Historical data (daily) shown; enable prediction to view forecast.</div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <button className={cn('px-2 py-1 rounded', horizon === 12 ? 'bg-primary text-primary-foreground' : 'bg-card')} onClick={() => setHorizon(12)}>1y</button>
                <button className={cn('px-2 py-1 rounded', horizon === 36 ? 'bg-primary text-primary-foreground' : 'bg-card')} onClick={() => setHorizon(36)}>3y</button>
                <button className={cn('px-2 py-1 rounded', horizon === 60 ? 'bg-primary text-primary-foreground' : 'bg-card')} onClick={() => setHorizon(60)}>5y</button>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={showPrediction} onChange={(e) => setShowPrediction(e.target.checked)} />
                <span>Show prediction</span>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={useServerPrediction} onChange={(e) => setUseServerPrediction(e.target.checked)} />
                <span>Server</span>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <select value={method} onChange={(e) => setMethod(e.target.value)} className="rounded px-2 py-1 bg-card">
                  <option value="loglinear">Log-linear</option>
                  <option value="arima">ARIMA (server)</option>
                </select>
              </label>
            </div>
          </div>
          {historyLoading ? (
            <div className="p-4 bg-card text-card-foreground border-border rounded">Loading chart...</div>
          ) : (
            <div className="p-4 bg-card text-card-foreground border-border rounded">
                <PriceChart data={history} predicted={predicted} fiat={fiat} />
                {diagnostics && (
                  <div className="mt-3 text-xs text-muted-foreground">
                    <div>Model: {diagnostics.method}</div>
                    <div>Points: {diagnostics.points}</div>
                    {diagnostics.slope !== undefined && <div>Slope: {diagnostics.slope.toFixed(6)}</div>}
                    {diagnostics.std !== undefined && <div>Std: {diagnostics.std.toFixed(6)}</div>}
                  </div>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
