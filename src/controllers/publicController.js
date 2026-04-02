const { validationResult } = require('express-validator');
const env = require('../config/env');
const postService = require('../services/postService');
const { getSiteOrigin, buildAbsoluteUrl, stripHtml } = require('../utils/seo');

const DEFAULT_IMAGE_PATH = '/public/images/hero-portrait.png';

function buildSeoPayload(req, options) {
  const siteOrigin = getSiteOrigin(req, env.siteUrl);
  const canonicalPath = options.canonicalPath;

  return {
    canonicalPath,
    canonicalUrl: buildAbsoluteUrl(siteOrigin, canonicalPath),
    currentUrl: buildAbsoluteUrl(siteOrigin, canonicalPath),
    pageImage: buildAbsoluteUrl(siteOrigin, options.pageImage || DEFAULT_IMAGE_PATH),
    ogType: options.ogType || 'website',
    metaRobots: options.metaRobots || 'index,follow',
    structuredData: options.structuredData || [],
  };
}

function buildWebsiteSchema(siteOrigin) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Life Harmony',
    url: buildAbsoluteUrl(siteOrigin, '/'),
    inLanguage: 'cs-CZ',
  };
}

function buildBusinessSchema(siteOrigin) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: 'Life Harmony',
    url: buildAbsoluteUrl(siteOrigin, '/'),
    image: buildAbsoluteUrl(siteOrigin, DEFAULT_IMAGE_PATH),
    description: 'Koučink, Feng Shui a citlivý restart života pro ženy 50+.',
    telephone: '+420602556479',
    email: 'meetinka@gmail.com',
    areaServed: 'CZ',
    inLanguage: 'cs-CZ',
  };
}

function renderHome(req, res) {
  const siteOrigin = getSiteOrigin(req, env.siteUrl);
  const latestPosts = postService.getPublishedPosts().slice(0, 3);

  res.render('public/home', {
    latestPosts,
    pageTitle: 'Life Harmony | Koučink a Feng Shui pro ženy 50+',
    pageDescription: 'Koučink, Feng Shui a citlivý restart života pro ženy 50+, které chtějí znovu cítit sílu, klid a směr.',
    ...buildSeoPayload(req, {
      canonicalPath: '/',
      pageImage: '/public/images/hero-portrait.png',
      structuredData: [
        buildWebsiteSchema(siteOrigin),
        buildBusinessSchema(siteOrigin),
      ],
    }),
  });
}

function renderCoaching(req, res) {
  const siteOrigin = getSiteOrigin(req, env.siteUrl);

  res.render('public/koucink', {
    pageTitle: 'Koučink | Life Harmony',
    pageDescription: 'Koučink pro ženy 50+, které chtějí nový směr, větší lehkost a vědomý restart v souladu se sebou.',
    ...buildSeoPayload(req, {
      canonicalPath: '/koucink',
      pageImage: '/public/images/meetinka.png',
      structuredData: [
        buildWebsiteSchema(siteOrigin),
        {
          '@context': 'https://schema.org',
          '@type': 'Service',
          name: 'Koučink | Life Harmony',
          provider: {
            '@type': 'Person',
            name: 'Dáša Amálie Černáková',
          },
          serviceType: 'Koučink pro ženy 50+',
          areaServed: 'CZ',
          url: buildAbsoluteUrl(siteOrigin, '/koucink'),
        },
      ],
    }),
  });
}

function renderFengShui(req, res) {
  const siteOrigin = getSiteOrigin(req, env.siteUrl);

  res.render('public/feng-shui', {
    pageTitle: 'Feng Shui | Life Harmony',
    pageDescription: 'Feng Shui konzultace pro harmonický domov, který podpoří tvoji energii, vztahy i nový životní začátek.',
    ...buildSeoPayload(req, {
      canonicalPath: '/feng-shui',
      pageImage: '/public/images/vyrovnanost.png',
      structuredData: [
        buildWebsiteSchema(siteOrigin),
        {
          '@context': 'https://schema.org',
          '@type': 'Service',
          name: 'Feng Shui | Life Harmony',
          provider: {
            '@type': 'Person',
            name: 'Dáša Amálie Černáková',
          },
          serviceType: 'Feng Shui konzultace',
          areaServed: 'CZ',
          url: buildAbsoluteUrl(siteOrigin, '/feng-shui'),
        },
      ],
    }),
  });
}

function renderBlogList(req, res) {
  const siteOrigin = getSiteOrigin(req, env.siteUrl);
  const posts = postService.getPublishedPosts();

  res.render('public/blog-list', {
    posts,
    pageTitle: 'Blog | Life Harmony',
    pageDescription: 'Články o harmonii domova, Feng Shui, koučinku a ženském restartu života.',
    ...buildSeoPayload(req, {
      canonicalPath: '/blog',
      pageImage: '/public/images/about-main.png',
      structuredData: [
        buildWebsiteSchema(siteOrigin),
        {
          '@context': 'https://schema.org',
          '@type': 'Blog',
          name: 'Life Harmony Blog',
          url: buildAbsoluteUrl(siteOrigin, '/blog'),
          inLanguage: 'cs-CZ',
        },
      ],
    }),
  });
}

function renderBlogDetail(req, res) {
  const validation = validationResult(req);
  if (!validation.isEmpty()) {
    return res.status(404).render('public/404', {
      pageTitle: 'Stránka nenalezena | Life Harmony',
      pageDescription: 'Požadovaná stránka nebyla nalezena.',
      metaRobots: 'noindex,follow',
      structuredData: [],
    });
  }

  const post = postService.getPostBySlug(req.params.slug);

  if (!post) {
    return res.status(404).render('public/404', {
      pageTitle: 'Stránka nenalezena | Life Harmony',
      pageDescription: 'Požadovaná stránka nebyla nalezena.',
      metaRobots: 'noindex,follow',
      structuredData: [],
    });
  }

  const siteOrigin = getSiteOrigin(req, env.siteUrl);
  const canonicalPath = `/blog/${post.slug}`;
  const articleDescription = post.excerpt || stripHtml(post.content).slice(0, 180) || 'Článek z blogu Life Harmony.';
  const articleImage = post.cover_image || '/public/images/about-main.png';

  return res.render('public/blog-detail', {
    post,
    pageTitle: `${post.title} | Life Harmony Blog`,
    pageDescription: articleDescription,
    ...buildSeoPayload(req, {
      canonicalPath,
      pageImage: articleImage,
      ogType: 'article',
      structuredData: [
        buildWebsiteSchema(siteOrigin),
        {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: post.title,
          description: articleDescription,
          url: buildAbsoluteUrl(siteOrigin, canonicalPath),
          mainEntityOfPage: buildAbsoluteUrl(siteOrigin, canonicalPath),
          image: [buildAbsoluteUrl(siteOrigin, articleImage)],
          datePublished: post.published_at || post.created_at,
          dateModified: post.updated_at || post.published_at || post.created_at,
          author: {
            '@type': 'Person',
            name: 'Dáša Amálie Černáková',
          },
          publisher: {
            '@type': 'Organization',
            name: 'Life Harmony',
            logo: {
              '@type': 'ImageObject',
              url: buildAbsoluteUrl(siteOrigin, '/public/images/logo-podpis.png'),
            },
          },
          inLanguage: 'cs-CZ',
        },
      ],
    }),
  });
}

module.exports = {
  renderHome,
  renderCoaching,
  renderFengShui,
  renderBlogList,
  renderBlogDetail,
};

