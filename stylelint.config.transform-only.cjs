'use strict';

module.exports = {
  plugins: ['stylelint-plugin-rhythmguard'],
  rules: {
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
