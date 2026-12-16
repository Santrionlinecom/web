// src/routes/berita/rss.xml/+server.ts — RSS SantriOnline News.
import type { RequestHandler } from '@sveltejs/kit';
import { feedBerita } from '$lib/server/feed-situs';

export const GET: RequestHandler = () => feedBerita();
