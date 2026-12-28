# Playora Search Console & Indexing Checklist

Date: 28 December 2026

## Implemented in the repository
- Public homepage and three game landing pages have canonical URLs and index/follow directives.
- Each game page has a unique title and description, Open Graph and large Twitter image metadata, VideoGame structured data and breadcrumb structured data.
- Game pages include original instructions, mobile/keyboard notes, FAQs and links to the other public games.
- Homepage publishes WebSite structured data.
- robots.txt references the public sitemap; sitemap lists only the homepage, three public games and privacy policy.
- CI checks landing-page metadata, structured data, FAQs, sitemap and robots availability.

## Manual Google Search Console setup
1. Open https://search.google.com/search-console/ and sign in to the Google account that owns Playora.
2. Add a URL-prefix property for https://playora-9k1s.onrender.com/ (or use a Domain property only if you control a domain with DNS verification).
3. Complete Google's ownership verification. Do not commit verification tokens or private credentials to the repository.
4. Open **Sitemaps** and submit: https://playora-9k1s.onrender.com/sitemap.xml
5. Use **URL Inspection** for the homepage and each of the three game landing pages. Request indexing only after the latest build is deployed and each URL is publicly reachable.
6. Review **Pages / Indexing** and **Performance / Search results** over the following weeks. Indexing is controlled by Google and is not guaranteed by submitting a sitemap.
7. Recheck the sitemap whenever the public game catalogue changes. Keep Shop Empire out of the sitemap while it is hidden.

## Important
- Repository changes do not affect the live site until the normal production deployment is performed.
- Search Console verification and sitemap submission require the site owner's Google account; they have not been performed by this code change.
- Search rankings and traffic are not guaranteed. Do not add fake ratings, reviews, player counts or unsupported claims to structured data.
- The current public hostname is the Render subdomain. If Playora later moves to a custom domain, update canonical URLs, Open Graph URLs, sitemap and robots references together.
