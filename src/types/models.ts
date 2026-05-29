export interface ModelEntry {
  id: string;
  provider: string;
  display_name?: string;
  context_window?: number;
  input_price_per_1m?: number;
  output_price_per_1m?: number;
  supports_caching?: boolean;
  supports_tools?: boolean;
  default_for?: string[];
}

export interface ModelsResponse {
  models: ModelEntry[];
}
