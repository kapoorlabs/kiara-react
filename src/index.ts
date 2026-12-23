export { useKiaraStore } from "./use-kiara-store.js";
export { useKiaraSearch, type UseKiaraSearchResult } from "./use-kiara-search.js";
export { useKiaraProjection, type UseKiaraProjectionResult } from "./use-kiara-projection.js";
export { useKiaraSuggestions, type UseKiaraSuggestionsOptions } from "./use-kiara-suggestions.js";
export {
  useKeywordSearch,
  type KeywordSearchMode,
  type UseKeywordSearchOptions,
} from "./use-keyword-search.js";
export {
  useKiaraSearchBox,
  type KiaraSearchBoxState,
  type UseKiaraSearchBoxOptions,
} from "./use-kiara-search-box.js";

export {
  createCondition,
  KeywordSearch,
  NormalizationProfile,
  Operator,
  QueryValidationError,
  type Operator as OperatorType,
} from "@kapoorlabs/kiara-ts";

export type {
  CompiledSchema,
  Condition,
  FieldName,
  KeywordSearchOptions,
  KeywordSearchResult,
  Store,
  StoreOptions,
} from "@kapoorlabs/kiara-ts";