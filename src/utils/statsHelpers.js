// Mathematical Helpers
const calculateMean = (arr) => {
  if (arr.length === 0) return 0;
  return arr.reduce((sum, val) => sum + val, 0) / arr.length;
};

const calculateMedian = (arr) => {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const calculateVariance = (arr, mean) => {
  if (arr.length <= 1) return 0;
  const sumSqDiff = arr.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0);
  return sumSqDiff / (arr.length - 1); // Sample variance
};

const calculateStdDev = (variance) => {
  return Math.sqrt(variance);
};

// Pearson Correlation Coefficient (r)
const calculatePearsonCorrelation = (arrX, arrY) => {
  const n = arrX.length;
  if (n === 0 || n !== arrY.length) return 0;

  const meanX = calculateMean(arrX);
  const meanY = calculateMean(arrY);

  let num = 0;
  let denX = 0;
  let denY = 0;

  for (let i = 0; i < n; i++) {
    const diffX = arrX[i] - meanX;
    const diffY = arrY[i] - meanY;
    num += diffX * diffY;
    denX += diffX * diffX;
    denY += diffY * diffY;
  }

  if (denX === 0 || denY === 0) return 0;
  return num / Math.sqrt(denX * denY);
};

// Student's T-Distribution CDF approximation to compute two-tailed p-value
const getTDistributionPValue = (t, df) => {
  t = Math.abs(t);
  df = Math.max(1, Math.round(df)); // Round to nearest integer degree of freedom

  const th = Math.atan(t / Math.sqrt(df));
  let p;

  if (df % 2 === 1) {
    let val = 0;
    if (df > 1) {
      let term = 1;
      let sum = 1;
      for (let i = 1; i <= (df - 3) / 2; i++) {
        term = term * (2 * i) / (2 * i + 1) * (df / (df + t * t));
        sum += term;
      }
      val = Math.sin(th) * sum;
    }
    p = 1 - (2 / Math.PI) * (th + val * Math.cos(th));
  } else {
    let term = 1;
    let sum = 1;
    for (let i = 1; i <= (df - 2) / 2; i++) {
      term = term * (2 * i - 1) / (2 * i) * (df / (df + t * t));
      sum += term;
    }
    p = 1 - Math.sin(th) * sum;
  }

  return Math.max(0, Math.min(1, p));
};

// Welch's T-Test (Unequal sample size, unequal variance)
const runWelchsTTest = (group1, group2) => {
  const n1 = group1.length;
  const n2 = group2.length;

  if (n1 <= 1 || n2 <= 1) {
    return { tValue: 0, pValue: 1.0, df: 1, significant: false };
  }

  const mean1 = calculateMean(group1);
  const mean2 = calculateMean(group2);

  const var1 = calculateVariance(group1, mean1);
  const var2 = calculateVariance(group2, mean2);

  // Welch-Satterthwaite t-statistic:
  const denominator = Math.sqrt((var1 / n1) + (var2 / n2));
  if (denominator === 0) {
    return { tValue: 0, pValue: 1.0, df: 1, significant: false };
  }

  const tValue = (mean1 - mean2) / denominator;

  // Degrees of freedom (Welch-Satterthwaite):
  const term1 = var1 / n1;
  const term2 = var2 / n2;
  const dfNumerator = Math.pow(term1 + term2, 2);
  const dfDenominator = (Math.pow(term1, 2) / (n1 - 1)) + (Math.pow(term2, 2) / (n2 - 1));
  const df = dfDenominator === 0 ? 1 : dfNumerator / dfDenominator;

  const pValue = getTDistributionPValue(tValue, df);
  const significant = pValue < 0.05;

  return {
    tValue: parseFloat(tValue.toFixed(4)),
    pValue: parseFloat(pValue.toFixed(4)),
    df: parseFloat(df.toFixed(2)),
    significant
  };
};

module.exports = {
  calculateMean,
  calculateMedian,
  calculateVariance,
  calculateStdDev,
  calculatePearsonCorrelation,
  getTDistributionPValue,
  runWelchsTTest
};
