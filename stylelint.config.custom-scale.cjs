'use strict';

module.exports = {
  plugins: ['stylelint-plugin-rhythmguard'],
  rules: {
    'rhythmguard/use-scale': [
      true,
      {
        preset: '8pt',
        customScale: [0, 6, 12, 18, 24, 36, 48, 72],
      },
    ],
  },
};
