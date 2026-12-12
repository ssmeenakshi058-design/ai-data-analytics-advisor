export type ColumnDataType =
  | 'numerical'
  | 'categorical'
  | 'date'
  | 'text'
  | 'boolean'
  | 'mixed';

export interface DistributionBin {
  label: string;
  count: number;
  percentage: number;
}

export interface NumericStats {
  min: number;
  q1: number;
  median: number;
  mean: number;
  q3: number;
  max: number;
  stdDev: number;
  iqr: number;
  skewness: number;
  zeroCount: number;
  negativeCount: number;
  outlierCount: number;
  outlierLowerBound: number;
  outlierUpperBound: number;
}

export interface DateStats {
  earliest: string;
  latest: string;
  spanDays: number;
}

export interface TextStats {
  minLength: number;
  maxLength: number;
  avgLength: number;
  avgWordCount: number;
}

export interface CategoryFrequency {
  value: string;
  count: number;
  percentage: number;
}

export interface ColumnProfile {
  name: string;
  index: number;
  dataType: ColumnDataType;
  nonNullCount: number;
  missingCount: number;
  missingPercentage: number;
  uniqueCount: number;
  uniquePercentage: number;
  isLikelyId: boolean;
  isConstant: boolean;
  hasWhitespaceOrCaseInconsistency: boolean;
  sampleValues: string[];
  numericStats?: NumericStats;
  dateStats?: DateStats;
  textStats?: TextStats;
  topCategories?: CategoryFrequency[];
  distribution: DistributionBin[];
  mixedTypeBreakdown?: {
    numericCount: number;
    dateCount: number;
    booleanCount: number;
    textCount: number;
  };
}

export type QualitySeverity = 'Critical' | 'Warning' | 'Advisory';

export interface DataQualityIssue {
  id: string;
  severity: QualitySeverity;
  category:
    | 'Missing Data'
    | 'Duplicate Records'
    | 'Outliers'
    | 'Mixed Data Types'
    | 'Cardinality & Identifiers'
    | 'Zero Variance'
    | 'Distribution Skew'
    | 'Formatting Consistency';
  title: string;
  affectedColumns: string[];
  metric: string;
  description: string;
}

export interface CorrelationPair {
  colA: string;
  colB: string;
  correlation: number;
}

export interface DatasetProfile {
  fileName: string;
  fileFormat: string;
  fileSizeBytes: number;
  sheetName?: string;
  availableSheets?: string[];
  rowCount: number;
  columnCount: number;
  totalCells: number;
  totalMissingCells: number;
  overallMissingPercentage: number;
  completenessPercentage: number;
  duplicateRowCount: number;
  duplicateRowPercentage: number;
  typeSummary: Record<ColumnDataType, number>;
  columns: ColumnProfile[];
  qualityIssues: DataQualityIssue[];
  topCorrelations: CorrelationPair[];
  representativeSample: Record<string, string | number | boolean | null>[];
  profiledAt: string;
}

export interface ParsedDataset {
  fileName: string;
  fileFormat: string;
  fileSizeBytes: number;
  sheetName?: string;
  availableSheets?: string[];
  headers: string[];
  rows: Record<string, unknown>[];
  rawWorkbookBuffer?: ArrayBuffer;
}

export interface PreprocessingRecommendation {
  area:
    | 'Missing Value Treatment'
    | 'Encoding'
    | 'Normalization & Scaling'
    | 'Data Cleaning'
    | 'Feature Engineering';
  priority: 'High' | 'Medium' | 'Low';
  targetColumns: string[];
  technique: string;
  rationale: string;
  implementationNote: string;
}

export interface AlgorithmRecommendation {
  rank: number;
  algorithmName: string;
  family: string;
  isBest: boolean;
  suitabilitySummary: string;
  justification: string;
  advantages: string[];
  limitations: string[];
  whenToPrefer: string;
}

export interface AnalyticalObjective {
  id: string;
  title: string;
  learningParadigm:
    | 'Supervised - Classification'
    | 'Supervised - Regression'
    | 'Supervised - Time Series'
    | 'Unsupervised - Clustering'
    | 'Unsupervised - Anomaly Detection'
    | 'Unsupervised - Association & Pattern Mining'
    | 'Unsupervised - Dimensionality Reduction';
  targetVariable: string;
  inputVariables: string[];
  relevanceExplanation: string;
  businessValue: string;
  algorithms: AlgorithmRecommendation[];
}

export interface StatisticalRecommendation {
  techniqueName: string;
  category: string;
  applicableColumns: string[];
  purpose: string;
  expectedOutcomes: string;
  assumptionsOrNotes: string;
}

export interface BusinessApplication {
  title: string;
  department: string;
  description: string;
  actionableSteps: string[];
  expectedOutcome: string;
}

export interface GeminiAdvisorReport {
  datasetDomainSummary: string;
  executiveOverview: string;
  readinessAssessment: string;
  preprocessingRecommendations: PreprocessingRecommendation[];
  analyticalObjectives: AnalyticalObjective[];
  statisticalRecommendations: StatisticalRecommendation[];
  businessInsights: {
    applications: BusinessApplication[];
    actionableRecommendations: string[];
    expectedOutcomes: string[];
    limitationsAndRisks: string[];
  };
  generatedAt: string;
  modelUsed: string;
}

export type DashboardSection =
  | 'upload'
  | 'overview'
  | 'profiling'
  | 'quality'
  | 'objectives'
  | 'algorithms'
  | 'statistics'
  | 'business';
