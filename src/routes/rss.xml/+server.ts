// src/routes/rss.xml/+server.ts — RSS gabungan berita + aplikasi.
import type { RequestHandler } from '@sveltejs/kit';
import { feedGabungan } from '$lib/server/feed-situs';

export const GET: RequestHandler = ({ fetch }) => feedGabungan('rss', fetch);
