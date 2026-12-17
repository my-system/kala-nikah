import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_THEME_IDS,
  buildInvitationOgTags,
  escapeHtmlAttr,
  injectOgTagsIntoHtml,
  parseFirestoreRestInvitation,
} from './ogMeta.ts';

test('ALL_THEME_IDS contains all 13 unique KalaNikah themes', () => {
  assert.equal(ALL_THEME_IDS.length, 13);
  assert.equal(new Set(ALL_THEME_IDS).size, 13);
  assert.ok(ALL_THEME_IDS.includes('ranah-minang-diorama'));
  assert.ok(ALL_THEME_IDS.includes('pendopo-cahaya-cinematic'));
  assert.ok(ALL_THEME_IDS.includes('layar-kisah-cinema'));
  assert.ok(ALL_THEME_IDS.includes('istana-kaca-botani'));
});

test('escapeHtmlAttr neutralizes quotes, angle brackets, and ampersands', () => {
  const escaped = escapeHtmlAttr(`" onclick="alert(1)" <script>&'`);
  assert.equal(escaped, '&quot; onclick=&quot;alert(1)&quot; &lt;script&gt;&amp;&#39;');
});

test('buildInvitationOgTags personalizes guest names, resolves relative images, and rejects data URLs', () => {
  const tagsWithPhoto = buildInvitationOgTags({
    origin: 'https://kalanikah.id/',
    slug: 'bagas-nadin',
    guestName: 'Bapak Budi & Keluarga',
    groomNickname: 'Bagas',
    brideNickname: 'Nadin',
    eventDate: '2026-12-19',
    venueShort: 'Plataran Menteng, Jakarta',
    coverPhoto: '/src/assets/images/wedding_cover_japandi.jpg',
  });

  assert.ok(tagsWithPhoto.title.includes('Bapak Budi & Keluarga'));
  assert.ok(tagsWithPhoto.title.includes('Bagas & Nadin'));
  assert.ok(tagsWithPhoto.description.includes('19 Desember 2026'));
  assert.ok(tagsWithPhoto.description.includes('Plataran Menteng, Jakarta'));
  assert.equal(tagsWithPhoto.image, 'https://kalanikah.id/src/assets/images/wedding_cover_japandi.jpg');
  assert.equal(
    tagsWithPhoto.url,
    'https://kalanikah.id/u/bagas-nadin?to=Bapak%20Budi%20%26%20Keluarga'
  );

  const tagsWithDataUrl = buildInvitationOgTags({
    origin: 'https://kalanikah.id',
    slug: 'bagas-nadin',
    groomNickname: 'Bagas',
    brideNickname: 'Nadin',
    coverPhoto: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
  });
  assert.equal(tagsWithDataUrl.image, 'https://kalanikah.id/pwa-512x512.png');

  const landingTags = buildInvitationOgTags({ origin: 'https://kalanikah.id' });
  assert.ok(landingTags.title.includes('KalaNikah'));
  assert.equal(landingTags.url, 'https://kalanikah.id/');
});

test('injectOgTagsIntoHtml updates meta tags cleanly and prevents attribute XSS', () => {
  const baseHtml = `<!doctype html>
<html>
  <head>
    <title>Default Title</title>
    <meta name="description" content="Default desc" />
    <meta property="og:title" content="Default OG" />
    <meta property="og:description" content="Default OG desc" />
    <meta property="og:image" content="/pwa-512x512.png" />
  </head>
  <body></body>
</html>`;

  const tags = buildInvitationOgTags({
    origin: 'https://kalanikah.id',
    slug: 'bagas-nadin',
    guestName: 'Ibu "Ani" <script>',
    groomNickname: 'Bagas',
    brideNickname: 'Nadin',
    coverPhoto: 'https://cdn.example.com/photo.jpg',
  });

  const injected = injectOgTagsIntoHtml(baseHtml, tags);
  assert.ok(injected.includes('&lt;script&gt;'));
  assert.ok(!injected.includes('<script>'));
  assert.ok(injected.includes('property="og:image" content="https://cdn.example.com/photo.jpg"'));
  assert.ok(injected.includes('name="twitter:image" content="https://cdn.example.com/photo.jpg"'));
  assert.equal(injected.match(/property="og:title"/g)?.length, 1);
  assert.equal(injected.match(/<title>/g)?.length, 1);
});

test('parseFirestoreRestInvitation ignores draft invitations and parses published snapshots', () => {
  const draftDoc = {
    fields: {
      status: { stringValue: 'draft' },
      data: {
        mapValue: {
          fields: {
            cover: {
              mapValue: {
                fields: {
                  groomNickname: { stringValue: 'Rahasia' },
                },
              },
            },
          },
        },
      },
    },
  };
  assert.equal(parseFirestoreRestInvitation(draftDoc), null);

  const publishedDoc = {
    fields: {
      status: { stringValue: 'published' },
      data: {
        mapValue: {
          fields: {
            cover: {
              mapValue: {
                fields: {
                  groomNickname: { stringValue: 'Bagas' },
                  brideNickname: { stringValue: 'Nadin' },
                  eventDate: { stringValue: '2026-12-19' },
                  venueShort: { stringValue: 'Plataran Menteng' },
                  coverPhoto: { stringValue: 'https://cdn.example.com/cover.jpg' },
                },
              },
            },
          },
        },
      },
    },
  };
  const parsed = parseFirestoreRestInvitation(publishedDoc);
  assert.ok(parsed !== null);
  assert.equal(parsed?.groomNickname, 'Bagas');
  assert.equal(parsed?.brideNickname, 'Nadin');
  assert.equal(parsed?.coverPhoto, 'https://cdn.example.com/cover.jpg');
});
