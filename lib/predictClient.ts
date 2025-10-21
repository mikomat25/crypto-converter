import axios from 'axios';

export async function getServerPrediction(crypto: string, fiat: string, months = 60, method = 'loglinear') {
  const url = `http://localhost:4000/predict?crypto=${encodeURIComponent(crypto)}&fiat=${encodeURIComponent(fiat)}&months=${months}&method=${method}`;
  const res = await axios.get(url, { timeout: 20000 });
  return res.data;
}
