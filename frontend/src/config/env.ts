type EnvConfig = {
  API_BASE_URL: string;
  APP_URL: string;
};

function required(value: string | undefined, key: string): string {
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const env: EnvConfig = {
  API_BASE_URL: required(
    import.meta.env.VITE_API_BASE_URL,
    "VITE_API_BASE_URL",
  ),
  APP_URL: required(import.meta.env.VITE_APP_URL, "VITE_APP_URL"),
};
