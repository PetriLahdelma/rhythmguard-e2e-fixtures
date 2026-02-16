'use strict';

module.exports = {
  plugins: ['stylelint-plugin-rhythmguard'],
  rules: {
    'rhythmguard/prefer-token': [
      true,
      {
        allowNumericScale: true,
        preset: 'rhythmic-8',
        customScale: [0, 6, 12, 18, 24, 36, 48, 72],
        tokenPattern: '^--space-',
      },
    ],
  },
};
