/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo/ios',
  // Engine and entitlement tests are pure; fix the zone so DST cases are deterministic.
  globalSetup: '<rootDir>/jest.global-setup.js',
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  testPathIgnorePatterns: ['/node_modules/', '/ios/', '/android/'],
};
