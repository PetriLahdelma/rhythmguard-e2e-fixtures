'use strict';

module.exports = {
  plugins: ['stylelint-plugin-rhythmguard'],
  rules: {
    'rhythmguard/use-scale': [
      true,
      {
        preset: 'rhythmic-4',
        customScale: [0, 4, 8, 12, 16, 24, 32, 40, 48, 64],
        tokenPattern: '^--space-',
        tokenFunctions: ['var', 'theme', 'token'],
        allowNegative: true,
        allowPercentages: true,
        baseFontSize: 16,
        fixToScale: true,
        enforceInsideMathFunctions: true,
      },
    ],
    'rhythmguard/prefer-token': [
      true,
      {
        tokenPattern: '^--space-',
        tokenFunctions: ['var', 'theme', 'token'],
        allowNumericScale: false,
        baseFontSize: 16,
        tokenMap: {
          '4px': 'var(--space-1)',
          '8px': 'var(--space-2)',
          '12px': 'var(--space-3)',
          '16px': 'var(--space-4)',
          '24px': 'var(--space-6)',
          '32px': 'var(--space-8)',
          '0.75rem': 'var(--space-3)',
          '1rem': 'var(--space-4)'
        },
      },
    ],
    'rhythmguard/no-offscale-transform': [
      true,
      {
        scale: [0, 4, 8, 12, 16, 24, 32, 40, 48, 64],
        allowNegative: true,
        allowPercentages: true,
        baseFontSize: 16,
        fixToScale: true,
      },
    ],
  },
};
