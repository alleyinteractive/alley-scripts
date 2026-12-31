const { defaults: tsjPreset } = require('ts-jest/presets');

module.exports = {
  preset: 'ts-jest',
  transform: {
    // For transformations with .ts and .tsx files.
    ...tsjPreset.transform,
    // For transformations with .js and .jsx files.
    '^.+\\.(js|jsx)$': 'babel-jest',
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    // Some dependencies have their own copy of React. Hooks work only if there is one copy.
    '^react$': require.resolve('react'),
    '^react-dom$': require.resolve('react-dom'),
  },
  modulePathIgnorePatterns: [
    '<rootDir>/dist/',
  ],
  testEnvironment: 'node',
};
