'use client';

import React, { useState, useEffect } from 'react';
import { convertCurrency, getTopCryptos, getSupportedFiats } from '../lib/api';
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

  useEffect(() => {
    const loadCryptos = async () => {
      const coins = await getTopCryptos(50);
      setCryptoOptions(coins.length > 0 ? coins : [{ value: 'bitcoin', label: 'Bitcoin (BTC)' }]);
    };
    loadCryptos();
  }, []);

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
    </div>
  );
}
