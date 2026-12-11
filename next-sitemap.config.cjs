module.exports = {
  siteUrl: 'https://www.custompatchamerica.com',

  generateRobotsTxt: true,
  generateIndexSitemap: false,
  autoLastmod: false,
  trailingSlash: false,
  sitemapSize: 50000,

  exclude: [
    '/admin',
    '/admin/*',
    '/api',
    '/api/*',
    '/404',
    '/500',
    '/test',
    '/test/*',
    '/blog/test',
    '/blog/*',
    '/blog-sitemap.xml',
    '/login',
    '/thank-you',
  ],

  robotsTxtOptions: {
    policies: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/api/'],
      },
    ],

    additionalSitemaps: [
      'https://www.custompatchamerica.com/blog-sitemap.xml',
    ],
  },

  transform: async (config, path) => {
    return {
      loc: path,
    };
  },
};