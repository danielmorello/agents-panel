import axios, { type AxiosInstance } from 'axios';

export function createBridgeClient(baseUrl: string, apiKey: string): AxiosInstance {
  return axios.create({
    baseURL: baseUrl.replace(/\/$/, ''),
    headers: {
      'x-api-key': apiKey,
      'Content-Type': 'application/json',
    },
    timeout: 15000,
    validateStatus: () => true,
  });
}
