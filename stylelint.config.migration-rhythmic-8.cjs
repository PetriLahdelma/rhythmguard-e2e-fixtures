'use strict';

module.exports = {
  plugins: ['stylelint-plugin-rhythmguard'],
  rules: {
    'rhythmguard/prefer-token': [
      true,
      {
        allowNumericScale: true,
        preset: 'rhythmic-8',
        tokenPattern: '^--space-',
      },
    ],
  },
};
