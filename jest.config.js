/** Engine tests run in plain Node — no React Native needed. */
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/src/engine/**/*.test.ts'],
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        tsconfig: {
          module: 'commonjs',
          target: 'es2020',
          strict: true,
          esModuleInterop: true,
          types: ['jest'],
        },
      },
    ],
  },
};
