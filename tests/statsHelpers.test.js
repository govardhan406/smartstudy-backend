const {
  calculateMean,
  calculateMedian,
  calculateVariance,
  calculateStdDev,
  calculatePearsonCorrelation,
  getTDistributionPValue,
  runWelchsTTest
} = require('../src/utils/statsHelpers');

describe('Statistical Helper Functions', () => {
  
  describe('calculateMean', () => {
    test('calculates the mean of a typical array of numbers', () => {
      expect(calculateMean([1, 2, 3, 4, 5])).toBe(3);
      expect(calculateMean([10, 20, 30])).toBe(20);
    });

    test('returns 0 for an empty array', () => {
      expect(calculateMean([])).toBe(0);
    });
  });

  describe('calculateMedian', () => {
    test('calculates the median for an odd-sized array', () => {
      expect(calculateMedian([5, 1, 3, 2, 4])).toBe(3);
    });

    test('calculates the median for an even-sized array', () => {
      expect(calculateMedian([1, 2, 5, 6])).toBe(3.5);
    });

    test('returns 0 for an empty array', () => {
      expect(calculateMedian([])).toBe(0);
    });
  });

  describe('calculateVariance', () => {
    test('calculates the sample variance', () => {
      const arr = [2, 4, 4, 4, 5, 5, 7, 9];
      const mean = calculateMean(arr); // Mean is 5
      // Differences from mean squared: [9, 1, 1, 1, 0, 0, 4, 16] -> Sum = 32
      // Sample variance = Sum / (n - 1) = 32 / 7 = 4.5714...
      expect(calculateVariance(arr, mean)).toBeCloseTo(4.5714, 4);
    });

    test('returns 0 for an array with 1 or fewer elements', () => {
      expect(calculateVariance([5], 5)).toBe(0);
      expect(calculateVariance([], 0)).toBe(0);
    });
  });

  describe('calculateStdDev', () => {
    test('calculates standard deviation from variance', () => {
      expect(calculateStdDev(9)).toBe(3);
      expect(calculateStdDev(4.571428)).toBeCloseTo(2.138, 3);
    });
  });

  describe('calculatePearsonCorrelation', () => {
    test('returns 1 for a perfect positive linear relationship', () => {
      const x = [1, 2, 3, 4, 5];
      const y = [2, 4, 6, 8, 10];
      expect(calculatePearsonCorrelation(x, y)).toBeCloseTo(1, 4);
    });

    test('returns -1 for a perfect negative linear relationship', () => {
      const x = [1, 2, 3, 4, 5];
      const y = [5, 4, 3, 2, 1];
      expect(calculatePearsonCorrelation(x, y)).toBeCloseTo(-1, 4);
    });

    test('returns near 0 for no relationship', () => {
      const x = [1, 2, 3, 4, 5];
      const y = [2, 5, 1, 8, 3];
      const r = calculatePearsonCorrelation(x, y);
      expect(r).toBeLessThan(0.5);
      expect(r).toBeGreaterThan(-0.5);
    });

    test('returns 0 if lengths mismatch or are empty', () => {
      expect(calculatePearsonCorrelation([1, 2], [1])).toBe(0);
      expect(calculatePearsonCorrelation([], [])).toBe(0);
    });
  });

  describe('getTDistributionPValue', () => {
    test('approximates standard p-values for key T-statistics', () => {
      // t = 2.776 with df = 4 is roughly p = 0.05
      expect(getTDistributionPValue(2.776, 4)).toBeCloseTo(0.05, 2);
      // t = 0 with any df is p = 1.0
      expect(getTDistributionPValue(0, 10)).toBe(1.0);
    });
  });

  describe('runWelchsTTest', () => {
    test('computes correct T-test results for unequal variance cohorts', () => {
      // Group A (Digital): High mean, low variance
      const groupA = [80, 85, 90, 88, 92]; // Mean = 87
      // Group B (Manual): Lower mean, higher variance
      const groupB = [60, 70, 55, 65, 80]; // Mean = 66
      
      const result = runWelchsTTest(groupA, groupB);
      expect(result.tValue).toBeGreaterThan(0);
      expect(result.pValue).toBeLessThan(0.05); // Should be statistically significant
      expect(result.significant).toBe(true);
    });

    test('handles small sample groups gracefully', () => {
      const result = runWelchsTTest([10], [10, 20]);
      expect(result.significant).toBe(false);
      expect(result.pValue).toBe(1.0);
    });
  });
});
