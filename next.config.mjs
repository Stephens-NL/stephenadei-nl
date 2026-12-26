import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

const config = {
  output: 'standalone',
  reactStrictMode: true,
  // Mail signature band (public/mail/, Gmail signatures cannot embed images). The file name carries the
  // version, so a changed image gets a new name and this can be cached for good.
  async headers() {
    return [
      { source: "/mail/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
};

export default withNextIntl(config);
