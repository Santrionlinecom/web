// src/routes/video/rss.xml/+server.ts — RSS dari JSON Feed app.santrionline.com/video/feed.json.
import type { RequestHandler } from '@sveltejs/kit';
import { feedBagianApp } from '$lib/server/feed-situs';

export const GET: RequestHandler = ({ fetch }) => feedBagianApp('video', fetch);
