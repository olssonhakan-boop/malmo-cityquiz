module.exports = {
  preset: '@react-native/jest-preset',
  testTimeout: 30000, // GitHubs datorer är ibland långsamma
  setupFiles: ['./jest.setup.js'],
};
