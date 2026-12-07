export { useKiaraStore } from "./use-kiara-store.js";
export { useKiaraSearch, type UseKiaraSearchResult } from "./use-kiara-search.js";
export {
  useKeywordSearch,
  type KeywordSearchMode,
  type UseKeywordSearchOptions,
} from "./use-keyword-search.js";

export {
  createCondition,
  KeywordSearch,
  NormalizationProfile,
  Operator,
  type Operator as OperatorType,
} from "@kapoorlabs/kiara-ts";

export type {
  CompiledSchema,
  Condition,
  KeywordSearchOptions,
  KeywordSearchResult,
  QueryValidationError,
  Store,
  StoreOptions,
} from "@kapoorlabs/kiara-ts";