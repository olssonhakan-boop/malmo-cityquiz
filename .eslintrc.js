module.exports = {
  root: true,
  extends: '@react-native',
  rules: {
    // Måtten räknas ut från skärmens storlek, så stilarna skrivs där de används
    'react-native/no-inline-styles': 'off',
  },
};
