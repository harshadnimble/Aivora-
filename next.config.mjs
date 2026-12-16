import path from "path";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: process.cwd(),
  webpack: (config, { isServer }) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      sharp$: false,
      "onnxruntime-node$": false,
      "@huggingface/transformers": isServer
        ? false
        : path.resolve(
            process.cwd(),
            "node_modules/@huggingface/transformers/dist/transformers.web.js",
          ),
    };

    if (!isServer) {
      config.module.rules.push({
        test: /\.m?js$/,
        include: [
          path.resolve(process.cwd(), "node_modules/@huggingface/transformers"),
          path.resolve(process.cwd(), "node_modules/onnxruntime-web"),
        ],
        parser: {
          url: false,
        },
      });
    }

    return config;
  },
};

export default nextConfig;
