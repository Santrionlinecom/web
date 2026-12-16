// src/routes/feed.json/+server.ts — JSON Feed 1.1 gabungan berita + aplikasi.
import type { RequestHandler } from '@sveltejs/kit';
import { feedGabungan } from '$lib/server/feed-situs';

export const GET: RequestHandler = ({ fetch }) => feedGabungan('json', fetch);
