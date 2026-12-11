var webpack = require('webpack');
var path = require('path');
var sourcePath = path.join(__dirname, './');
var outPath = path.join(__dirname, './out');
var HtmlWebpackPlugin = require('html-webpack-plugin');

const baseRules = require('./weback.rules');
const TsConfigPathsPlugin = require('tsconfig-paths-webpack-plugin');
/** @type {import('webpack').Configuration} */
module.exports = {
  context: sourcePath,
  entry: {
    app: './index.tsx',
  },
  output: {
    path: outPath,
    // Content-hashed filenames so each deploy cache-busts only the files that
    // actually changed; unchanged chunks keep their long-lived CDN cache.
    // (The entry used to be a fixed `bundle.js` with no cache-busting.)
    filename: '[name].[contenthash:8].js',
    chunkFilename: '[name].[contenthash:8].js',
    publicPath: '/',
  },
  target: 'web',
  mode: 'production',
  optimization: {
    // Separate the webpack runtime into its own chunk. It changes only when
    // the chunk graph changes, so app-code edits won't invalidate its cache.
    runtimeChunk: 'single',
    splitChunks: {
      // Split both initial and async chunks so shared code is deduplicated and
      // each large, slow-changing dependency gets its own cacheable file.
      chunks: 'all',
      maxInitialRequests: 20,
      maxAsyncRequests: 30,
      cacheGroups: {
        // react / react-dom / scheduler: the most stable vendor code.
        reactVendor: {
          test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
          name: 'react-vendor',
          priority: 30,
        },
        // The npm monaco-editor build pulled in by the editor's language
        // services. Large, and changes only when the monaco-editor dep bumps.
        monaco: {
          test: /[\\/]node_modules[\\/]monaco-editor[\\/]/,
          name: 'monaco',
          priority: 25,
        },
        // The two first-party published libs (graphql-editor, graphql-editor-worker).
        editorLibs: {
          test: /[\\/]packages[\\/](editor|editor-worker)[\\/]lib[\\/]/,
          name: 'editor-libs',
          priority: 20,
        },
        // Everything else under node_modules that is part of the initial graph.
        // Scoped to initial chunks so async-only deps (socket.io, yjs, y-monaco)
        // stay in their per-app async chunks instead of being hoisted to startup.
        vendor: {
          test: /[\\/]node_modules[\\/]/,
          name: 'vendor',
          chunks: 'initial',
          priority: -20,
          reuseExistingChunk: true,
        },
      },
    },
  },
  resolve: {
    extensions: ['.mjs', '.js', '.jsx', '.ts', '.tsx'],
    mainFields: ['module', 'browser', 'main'],
    plugins: [new TsConfigPathsPlugin({})],
  },
  module: {
    rules: [
      ...baseRules,
      {
        test: /\.html$/,
        loader: 'html-loader',
      },
      {
        test: /\.css$/i,
        use: ['style-loader', 'css-loader'],
      },
    ],
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: 'assets/index.html',
    }),
  ],
};
