import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import { Card, Icon, usePremiumStyles } from '../../../components/premium';
import { StackPage, StateView } from '../../../components/StackPage';
import { createStyles, useTheme } from '../../../lib/theme';
import { useResource } from '../../../lib/useResource';
import { font } from '../../../theme';
import { BlogPost, fetchBlogPage, fetchBlogPost } from '../api/content';
import { excerpt, formatDate, htmlToBlocks, openExternal } from '../utils';
import type { ToolNav } from '../nav';

/** Blog list — `GET /api/blogs-frontend` (10 per page). */
export function BlogScreen({ nav }: { nav: ToolNav }) {
  const first = useResource('blog:1', () => fetchBlogPage(1));
  const p = usePremiumStyles();
  const s = useStyles();
  const { colors } = useTheme();
  const [more, setMore] = useState<{ posts: BlogPost[]; page: number }>({ posts: [], page: 1 });
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string>();

  // Reset extra pages when page 1 is refreshed.
  const firstPosts = first.status === 'success' ? first.data.posts : undefined;
  useEffect(() => { setMore({ posts: [], page: 1 }); }, [firstPosts]);

  const loadMore = async () => {
    setLoadingMore(true); setMoreError(undefined);
    try { const next = await fetchBlogPage(more.page + 1); setMore(m => ({ posts: [...m.posts, ...next.posts], page: next.page })); }
    catch (e) { setMoreError(e instanceof Error ? e.message : 'Couldn’t load more articles.'); }
    finally { setLoadingMore(false); }
  };

  return <StackPage over="Study tools" title="Blog" onBack={nav.back}
    onRefresh={first.status === 'success' ? first.refresh : undefined} refreshing={first.status === 'success' && first.refreshing}>
    {first.status === 'loading' && <StateView kind="loading" label="Loading articles" />}
    {first.status === 'error' && <StateView kind="error" message={first.error.message} onRetry={first.retry} />}
    {first.status === 'success' && (first.data.total === 0
      ? <StateView kind="empty" icon="newspaper-outline" title="No articles yet"
          message="PTE tips, exam updates and study guides from AIGMA will appear here." action={{ label: 'Browse templates', onPress: () => nav.push({ name: 'materials', typeName: 'Templates' }) }} />
      : <>
        {[...first.data.posts, ...more.posts].map(post => <Card key={post.id} style={s.card} onPress={() => nav.push({ name: 'post', id: post.id })} label={post.title}>
          {post.imageUrl && <Image source={{ uri: post.imageUrl }} style={s.cover} resizeMode="cover" accessibilityIgnoresInvertColors />}
          <View style={s.cardBody}>
            {formatDate(post.publishedAt) && <Text style={p.small}>{formatDate(post.publishedAt)}</Text>}
            <Text style={s.title} numberOfLines={2}>{post.title}</Text>
            <Text style={p.body} numberOfLines={3}>{excerpt(post.html)}</Text>
          </View>
        </Card>)}
        {more.page < first.data.lastPage &&
          <Pressable onPress={loadMore} disabled={loadingMore} accessibilityRole="button" style={s.more}>
            {loadingMore ? <ActivityIndicator color={colors.gold} /> : <Text style={s.moreText}>Load more articles</Text>}
          </Pressable>}
        {moreError && <Text style={[p.small, { textAlign: 'center', color: colors.red }]}>{moreError}</Text>}
      </>)}
  </StackPage>;
}

/** Article — `GET /api/blogs/{id}`; HTML is shown as plain text blocks (never rendered). */
export function BlogPostScreen({ nav, id }: { nav: ToolNav; id: number }) {
  const res = useResource(`blog:post:${id}`, () => fetchBlogPost(id));
  const p = usePremiumStyles();
  const s = useStyles();
  const { colors } = useTheme();
  return <StackPage over="Study tools" title="Blog" onBack={nav.back}>
    {res.status === 'loading' && <StateView kind="loading" label="Loading article" />}
    {res.status === 'error' && <StateView kind="error" message={res.error.message} onRetry={res.retry} />}
    {res.status === 'success' && <>
      <Text style={s.articleTitle} accessibilityRole="header">{res.data.title}</Text>
      {formatDate(res.data.publishedAt) && <Text style={p.small}>{formatDate(res.data.publishedAt)}</Text>}
      {res.data.imageUrl && <Image source={{ uri: res.data.imageUrl }} style={[s.cover, s.hero]} resizeMode="cover" accessibilityIgnoresInvertColors />}
      {res.data.youtubeUrl && <Pressable onPress={() => openExternal(res.data.youtubeUrl ?? '')} accessibilityRole="link" style={s.video}>
        <Icon name="logo-youtube" size={20} color={colors.red} /><Text style={s.videoText}>Watch the video</Text>
      </Pressable>}
      {htmlToBlocks(res.data.html).map((b, k) => b.kind === 'h'
        ? <Text key={k} style={s.h} accessibilityRole="header">{b.text}</Text>
        : b.kind === 'li'
          ? <View key={k} style={s.li}><Text style={s.bullet}>•</Text><Text style={[s.para, { flex: 1 }]}>{b.text}</Text></View>
          : <Text key={k} style={s.para}>{b.text}</Text>)}
    </>}
  </StackPage>;
}

const useStyles = createStyles(c => ({
  card: { overflow: 'hidden' },
  cover: { width: '100%', aspectRatio: 16 / 9, backgroundColor: c.surface2 },
  hero: { borderRadius: 16 },
  cardBody: { padding: 16, gap: 6 },
  title: { fontFamily: font.display, fontSize: 21, lineHeight: 26, color: c.text },
  more: { height: 48, borderRadius: 14, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface },
  moreText: { fontFamily: font.bold, fontSize: 14, color: c.link },
  articleTitle: { fontFamily: font.display, fontSize: 26, lineHeight: 32, color: c.text },
  h: { fontFamily: font.display, fontSize: 21, lineHeight: 27, color: c.text, marginTop: 6 },
  para: { fontFamily: font.regular, fontSize: 16, lineHeight: 26, color: c.text2 },
  li: { flexDirection: 'row', gap: 10, paddingLeft: 4 },
  bullet: { fontFamily: font.bold, fontSize: 16, lineHeight: 26, color: c.gold },
  video: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, alignSelf: 'flex-start' },
  videoText: { fontFamily: font.bold, fontSize: 14, color: c.text },
}));
