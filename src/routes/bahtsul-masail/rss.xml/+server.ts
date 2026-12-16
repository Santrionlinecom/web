// src/routes/bahtsul-masail/rss.xml/+server.ts — RSS dari JSON Feed app.santrionline.com/bahtsul-masail/feed.json.
import type { RequestHandler } from '@sveltejs/kit';
import { feedBagianApp } from '$lib/server/feed-situs';

export const GET: RequestHandler = ({ fetch }) => feedBagianApp('bahtsul-masail', fetch);
