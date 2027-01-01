/**
 * Streamings oferecidos no onboarding ("meus streamings"). Os nomes batem com
 * os valores que o sync grava em Series.watchProviders, para o filtro por
 * assinatura funcionar sem traducao.
 */
export const STREAMING_PROVIDERS = [
  "Netflix",
  "Prime Video",
  "Disney+",
  "Max",
  "Globoplay",
  "Apple TV+",
  "Paramount+",
  "Crunchyroll"
] as const;

export type StreamingProvider = (typeof STREAMING_PROVIDERS)[number];

export function isStreamingProvider(value: string): value is StreamingProvider {
  return (STREAMING_PROVIDERS as readonly string[]).includes(value);
}
