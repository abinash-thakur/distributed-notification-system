module.exports = {
    root: true,
    parser: '@typescript-eslint/parser',
    parserOptions: {
        project: './tsconfig.json',
        sourceType: 'module',
    },
    plugins: ['@typescript-eslint'],
    extends: ['plugin:@typescript-eslint/recommended', 'eslint-config-prettier'],
    env: {
        node: true,
        jest: true,
    },
    ignorePatterns: ['dist', 'coverage'],
};
